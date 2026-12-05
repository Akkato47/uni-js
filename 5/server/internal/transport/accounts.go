package transport

import (
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"

	"encoding/json"
	"errors"
	"io"
	"log"
	"math"
	"net/http"
	"net/mail"
	"regexp"
	"strconv"
	"strings"

	"uni-js/market/internal/platform/yandex"
	"uni-js/market/internal/repository"
	"unicode/utf8"
)

type accountAPI struct {
	store  repository.Accounts
	yandex yandex.Client
}

func RegisterAccounts(mux *http.ServeMux, store repository.Accounts, provider yandex.Client) {
	a := accountAPI{store, provider}
	mux.HandleFunc("POST /api/auth/register", a.authenticate)
	mux.HandleFunc("POST /api/auth/login", a.authenticate)
	mux.HandleFunc("GET /api/auth/session", a.session)
	mux.HandleFunc("GET /api/auth/yandex", a.yandexStart)
	mux.HandleFunc("GET /api/auth/yandex/callback", a.yandexCallback)
	mux.HandleFunc("POST /api/auth/logout", a.logout)
	for _, pattern := range []string{"GET /api/purchases", "POST /api/purchases", "PATCH /api/purchases/{id}", "DELETE /api/purchases/{id}"} {
		mux.HandleFunc(pattern, a.purchases)
	}
}
func reply(w http.ResponseWriter, v any) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(v)
}
func internal(w http.ResponseWriter, err error) {
	log.Print(err)
	http.Error(w, "Ошибка базы данных", 500)
}
func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192))
	d.DisallowUnknownFields()
	if d.Decode(v) != nil || d.Decode(new(any)) != io.EOF {
		http.Error(w, "Некорректные данные", 400)
		return false
	}
	return true
}

// Browsers cannot send this header cross-origin without a successful CORS preflight.
func writable(w http.ResponseWriter, r *http.Request) bool {
	if r.Header.Get("X-Kurs-Client") != "web" {
		http.Error(w, "Запрос отклонён", 403)
		return false
	}
	return true
}
func (a accountAPI) authenticate(w http.ResponseWriter, r *http.Request) {
	if !writable(w, r) {
		return
	}
	var input struct{ Email, Password string }
	if !decode(w, r, &input) {
		return
	}
	email := strings.ToLower(strings.TrimSpace(input.Email))
	address, err := mail.ParseAddress(email)
	if err != nil || address.Address != email || len(email) > 254 || utf8.RuneCountInString(input.Password) < 8 || len(input.Password) > 256 {
		http.Error(w, "Введите email и пароль от 8 символов (до 256 байт)", 400)
		return
	}
	register := r.URL.Path == "/api/auth/register"
	var user repository.User
	var hash []byte
	salt := make([]byte, 16)
	if register {
		rand.Read(salt)
	} else {
		user, salt, hash, err = a.store.Credentials(r.Context(), email)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			internal(w, err)
			return
		}
	}
	derived, err := pbkdf2.Key(sha256.New, input.Password, salt, 600000, 32)
	if err != nil {
		internal(w, err)
		return
	}
	if register {
		user, err = a.store.Register(r.Context(), email, salt, derived)
		if repository.Duplicate(err) {
			http.Error(w, "Этот email уже зарегистрирован", 409)
			return
		}
		if err != nil {
			internal(w, err)
			return
		}
	} else if subtle.ConstantTimeCompare(hash, derived) != 1 {
		http.Error(w, "Неверный email или пароль", 401)
		return
	}
	if err := a.startSession(w, r, user.ID); err != nil {
		internal(w, err)
		return
	}
	reply(w, user)
}
func (a accountAPI) session(w http.ResponseWriter, r *http.Request) {
	user, err := a.currentUser(w, r)
	if errors.Is(err, sql.ErrNoRows) {
		reply(w, nil)
		return
	}
	if err != nil {
		internal(w, err)
		return
	}
	reply(w, user)
}
func (a accountAPI) logout(w http.ResponseWriter, r *http.Request) {
	if !writable(w, r) {
		return
	}
	if err := a.store.EndSession(r.Context(), cookieDigest(r, "access_token"), cookieDigest(r, "refresh_token")); err != nil {
		internal(w, err)
		return
	}
	for _, name := range []string{"access_token", "refresh_token"} {
		setToken(w, r, name, "", -1)
	}
	reply(w, nil)
}

var uuid = regexp.MustCompile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")

func (a accountAPI) purchases(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" && !writable(w, r) {
		return
	}
	user, err := a.currentUser(w, r)
	if errors.Is(err, sql.ErrNoRows) {
		http.Error(w, "Войдите в аккаунт", 401)
		return
	}
	if err != nil {
		internal(w, err)
		return
	}
	if strconv.FormatInt(user.ID, 10) != r.Header.Get("X-Kurs-Account") {
		http.Error(w, "Аккаунт изменился. Обновите страницу", 409)
		return
	}
	if r.Method == "GET" {
		items, err := a.store.List(r.Context(), user.ID)
		if err != nil {
			internal(w, err)
			return
		}
		reply(w, items)
		return
	}
	var p repository.Purchase
	if !decode(w, r, &p) {
		return
	}
	if r.Method != "POST" {
		p.ID = r.PathValue("id")
	}
	if !uuid.MatchString(p.ID) || (r.Method != "DELETE" && (p.Price <= 0 || p.Quantity <= 0 || math.IsInf(p.Price*p.Quantity, 0))) {
		http.Error(w, "Проверьте данные покупки", 400)
		return
	}
	if r.Method == "POST" {
		if !coinID.MatchString(p.Coin) || strings.TrimSpace(p.Name) == "" || len(p.Name) > 512 || p.Date.IsZero() {
			http.Error(w, "Проверьте монету и дату покупки", 400)
			return
		}
		err = a.store.Add(r.Context(), user.ID, p)
		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "Покупка уже перенесена", 409)
			return
		}
	} else {
		var ok bool
		ok, err = a.store.Change(r.Context(), user.ID, p, r.Method == "DELETE")
		if err == nil && !ok {
			http.Error(w, "Запись изменилась. Проверьте актуальную историю", 409)
			return
		}
	}
	if err != nil {
		internal(w, err)
		return
	}
	reply(w, nil)
}
