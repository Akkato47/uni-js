package yandex

import (
	"context"
	"io"
	"net/http"
	"net/url"
	"strings"
	"testing"
)

type roundTrip func(*http.Request) (*http.Response, error)

func (f roundTrip) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func TestIdentity(t *testing.T) {
	c := Client{ID: "test-app", Secret: "test-only", Callback: "http://localhost/callback"}
	authorize, err := url.Parse(c.AuthorizationURL("state", "verifier"))
	if err != nil || authorize.Query().Get("code_challenge_method") != "S256" || authorize.Query().Get("state") != "state" {
		t.Fatal("invalid authorization redirect")
	}
	c.HTTP = &http.Client{Transport: roundTrip(func(r *http.Request) (*http.Response, error) {
		var body string
		switch r.URL.Host {
		case "oauth.yandex.ru":
			id, secret, ok := r.BasicAuth()
			if !ok || id != c.ID || secret != c.Secret || r.FormValue("code_verifier") != "verifier" {
				t.Fatal("invalid exchange")
			}
			body = `{"access_token":"example"}`
		case "login.yandex.ru":
			if r.Header.Get("Authorization") != "OAuth example" || r.URL.Query().Has("oauth_token") {
				t.Fatal("invalid profile authorization")
			}
			body = `{"client_id":"test-app","id":"123","default_email":"user@example.test"}`
		default:
			t.Fatal("unexpected destination")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(body)), Header: make(http.Header)}, nil
	})}
	profile, err := c.Identity(context.Background(), "code", "verifier")
	if err != nil || profile.ID != "123" {
		t.Fatalf("profile: %+v, error: %v", profile, err)
	}
}
