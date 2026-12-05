package transport

import (
	"crypto/subtle"
	"database/sql"
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"uni-js/market/internal/repository"
)

const stateName = "kurs_oauth_state"

func oauthCookie(w http.ResponseWriter, r *http.Request, value string, maxAge int) {
	http.SetCookie(w, &http.Cookie{Name: stateName, Value: value, Path: "/api/auth/yandex/callback", HttpOnly: true, Secure: secureRequest(r), SameSite: http.SameSiteLaxMode, MaxAge: maxAge})
}
func oauthResult(w http.ResponseWriter, r *http.Request, reason string) {
	location := "/#/portfolio"
	if reason != "" {
		location += "?oauth=" + reason
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Referrer-Policy", "no-referrer")
	http.Redirect(w, r, location, http.StatusSeeOther)
}
func (a accountAPI) yandexStart(w http.ResponseWriter, r *http.Request) {
	if !a.yandex.Enabled() {
		oauthResult(w, r, "setup")
		return
	}
	state, verifier := randomToken(), randomToken()
	if err := a.store.BeginOAuth(r.Context(), tokenDigest(state), verifier); err != nil {
		oauthResult(w, r, "failed")
		return
	}
	oauthCookie(w, r, state, 600)
	w.Header().Set("Cache-Control", "no-store")
	http.Redirect(w, r, a.yandex.AuthorizationURL(state, verifier), http.StatusSeeOther)
}
func (a accountAPI) yandexCallback(w http.ResponseWriter, r *http.Request) {
	state := r.URL.Query().Get("state")
	cookie, err := r.Cookie(stateName)
	if !a.yandex.Enabled() || err != nil || state == "" || subtle.ConstantTimeCompare([]byte(state), []byte(cookie.Value)) != 1 {
		oauthResult(w, r, "expired")
		return
	}
	oauthCookie(w, r, "", -1)
	verifier, err := a.store.ConsumeOAuth(r.Context(), tokenDigest(state))
	if errors.Is(err, sql.ErrNoRows) {
		oauthResult(w, r, "expired")
		return
	}
	if err != nil {
		oauthResult(w, r, "failed")
		return
	}
	code := r.URL.Query().Get("code")
	if code == "" {
		oauthResult(w, r, "cancelled")
		return
	}
	profile, err := a.yandex.Identity(r.Context(), code, verifier)
	if err != nil {
		oauthResult(w, r, "failed")
		return
	}
	email := strings.ToLower(strings.TrimSpace(profile.Email))
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email {
		oauthResult(w, r, "failed")
		return
	}
	user, err := a.store.YandexAccount(r.Context(), profile.ID, email)
	if repository.Duplicate(err) {
		oauthResult(w, r, "email")
		return
	}
	if err != nil {
		oauthResult(w, r, "failed")
		return
	}
	if err := a.startSession(w, r, user.ID); err != nil {
		oauthResult(w, r, "failed")
		return
	}
	oauthResult(w, r, "")
}
