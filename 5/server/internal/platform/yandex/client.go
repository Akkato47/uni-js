package yandex

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
)

type Client struct {
	ID, Secret, Callback string
	HTTP                 *http.Client
}

func (c Client) Enabled() bool { return c.ID != "" && c.Secret != "" && c.Callback != "" }
func (c Client) AuthorizationURL(state, verifier string) string {
	digest := sha256.Sum256([]byte(verifier))
	q := url.Values{"response_type": {"code"}, "client_id": {c.ID}, "redirect_uri": {c.Callback}, "scope": {"login:email"}, "state": {state}, "code_challenge": {base64.RawURLEncoding.EncodeToString(digest[:])}, "code_challenge_method": {"S256"}}
	return "https://oauth.yandex.ru/authorize?" + q.Encode()
}

type Identity struct {
	ID       string `json:"id"`
	Email    string `json:"default_email"`
	ClientID string `json:"client_id"`
}

func (c Client) Identity(ctx context.Context, code, verifier string) (Identity, error) {
	var profile Identity
	body := url.Values{"grant_type": {"authorization_code"}, "code": {code}, "code_verifier": {verifier}, "redirect_uri": {c.Callback}}
	req, err := http.NewRequestWithContext(ctx, "POST", "https://oauth.yandex.ru/token", strings.NewReader(body.Encode()))
	if err != nil {
		return profile, err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.SetBasicAuth(c.ID, c.Secret)
	var token struct {
		Access string `json:"access_token"`
	}
	if err := c.read(req, &token); err != nil {
		return profile, err
	}
	if token.Access == "" {
		return profile, errors.New("missing OAuth token")
	}
	req, err = http.NewRequestWithContext(ctx, "GET", "https://login.yandex.ru/info?format=json", nil)
	if err != nil {
		return profile, err
	}
	req.Header.Set("Authorization", "OAuth "+token.Access)
	if err := c.read(req, &profile); err != nil {
		return profile, err
	}
	if profile.ID == "" || profile.ClientID != c.ID || profile.Email == "" {
		return profile, errors.New("incomplete identity")
	}
	return profile, nil
}
func (c Client) read(req *http.Request, target any) error {
	res, err := c.HTTP.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return errors.New("Yandex rejected request")
	}
	return json.NewDecoder(io.LimitReader(res.Body, 64<<10)).Decode(target)
}
