package repository

import (
	"context"
	"database/sql"
	"errors"
	"time"
)

const AccessTTL = 15 * time.Minute
const RefreshTTL = 30 * 24 * time.Hour

func (a Accounts) SaveSession(ctx context.Context, owner int64, access, refresh []byte) error {
	now := time.Now()
	_, err := a.DB.ExecContext(ctx, "INSERT INTO login_sessions(account_id,access_digest,refresh_digest,access_until,refresh_until) VALUES($1,$2,$3,$4,$5)", owner, access, refresh, now.Add(AccessTTL), now.Add(RefreshTTL))
	return err
}
func (a Accounts) Access(ctx context.Context, access []byte) (User, error) {
	var u User
	err := a.DB.QueryRowContext(ctx, "SELECT a.id,a.email FROM accounts a JOIN login_sessions s ON a.id=s.account_id WHERE s.access_digest=$1 AND s.access_until>now()", access).Scan(&u.ID, &u.Email)
	return u, err
}

// Only the winning concurrent request sets cookies. Its peers can finish using the prior refresh token briefly.
func (a Accounts) Rotate(ctx context.Context, old, access, refresh []byte) (User, bool, error) {
	var u User
	now := time.Now()
	err := a.DB.QueryRowContext(ctx, `UPDATE login_sessions s SET previous_refresh=s.refresh_digest,rotated_at=now(),
 access_digest=$2,refresh_digest=$3,access_until=$4,refresh_until=$5 FROM accounts a
 WHERE a.id=s.account_id AND s.refresh_digest=$1 AND s.refresh_until>now() RETURNING a.id,a.email`, old, access, refresh, now.Add(AccessTTL), now.Add(RefreshTTL)).Scan(&u.ID, &u.Email)
	if !errors.Is(err, sql.ErrNoRows) {
		return u, err == nil, err
	}
	err = a.DB.QueryRowContext(ctx, `SELECT a.id,a.email FROM login_sessions s JOIN accounts a ON s.account_id=a.id
 WHERE s.previous_refresh=$1 AND s.rotated_at>now()-interval '15 seconds' AND s.refresh_until>now()`, old).Scan(&u.ID, &u.Email)
	return u, false, err
}
func (a Accounts) EndSession(ctx context.Context, access, refresh []byte) error {
	_, err := a.DB.ExecContext(ctx, "DELETE FROM login_sessions WHERE access_digest=$1 OR refresh_digest=$2 OR previous_refresh=$2", access, refresh)
	return err
}
func (a Accounts) BeginOAuth(ctx context.Context, state []byte, verifier string) error {
	_, err := a.DB.ExecContext(ctx, "DELETE FROM oauth_attempts WHERE expires_at<=now()")
	if err != nil {
		return err
	}
	_, err = a.DB.ExecContext(ctx, "INSERT INTO oauth_attempts VALUES($1,$2,now()+interval '10 minutes')", state, verifier)
	return err
}
func (a Accounts) ConsumeOAuth(ctx context.Context, state []byte) (string, error) {
	var verifier string
	err := a.DB.QueryRowContext(ctx, "DELETE FROM oauth_attempts WHERE state_digest=$1 AND expires_at>now() RETURNING verifier", state).Scan(&verifier)
	return verifier, err
}
func (a Accounts) YandexAccount(ctx context.Context, id, email string) (User, error) {
	var u User
	// An email match alone must never grant access to a password account.
	err := a.DB.QueryRowContext(ctx, "INSERT INTO accounts(yandex_id,email) VALUES($1,$2) ON CONFLICT(yandex_id) DO UPDATE SET yandex_id=excluded.yandex_id RETURNING id,email", id, email).Scan(&u.ID, &u.Email)
	return u, err
}
