package transport

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"net/http"
	"uni-js/market/internal/repository"
)

func randomToken() string {
	raw := make([]byte, 32)
	rand.Read(raw)
	return base64.RawURLEncoding.EncodeToString(raw)
}
func tokenDigest(token string) []byte { sum := sha256.Sum256([]byte(token)); return sum[:] }
func cookieDigest(r *http.Request, name string) []byte {
	cookie, err := r.Cookie(name)
	if err != nil {
		return nil
	}
	return tokenDigest(cookie.Value)
}
func secureRequest(r *http.Request) bool {
	return r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https"
}
func setToken(w http.ResponseWriter, r *http.Request, name, value string, maxAge int) {
	http.SetCookie(w, &http.Cookie{Name: name, Value: value, Path: "/api/", HttpOnly: true, Secure: secureRequest(r), SameSite: http.SameSiteStrictMode, MaxAge: maxAge})
}
func writeTokens(w http.ResponseWriter, r *http.Request, access, refresh string) {
	setToken(w, r, "access_token", access, int(repository.AccessTTL.Seconds()))
	setToken(w, r, "refresh_token", refresh, int(repository.RefreshTTL.Seconds()))
}
func (a accountAPI) startSession(w http.ResponseWriter, r *http.Request, owner int64) error {
	access, refresh := randomToken(), randomToken()
	if err := a.store.SaveSession(r.Context(), owner, tokenDigest(access), tokenDigest(refresh)); err != nil {
		return err
	}
	writeTokens(w, r, access, refresh)
	return nil
}
func (a accountAPI) currentUser(w http.ResponseWriter, r *http.Request) (repository.User, error) {
	if digest := cookieDigest(r, "access_token"); digest != nil {
		user, err := a.store.Access(r.Context(), digest)
		if !errors.Is(err, sql.ErrNoRows) {
			return user, err
		}
	}
	previous := cookieDigest(r, "refresh_token")
	if previous == nil {
		return repository.User{}, sql.ErrNoRows
	}
	access, refresh := randomToken(), randomToken()
	user, rotated, err := a.store.Rotate(r.Context(), previous, tokenDigest(access), tokenDigest(refresh))
	if rotated {
		writeTokens(w, r, access, refresh)
	}
	return user, err
}
