package repository

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"
	"github.com/lib/pq"
	"time"
)

//go:embed accounts.sql
var schema string

type Accounts struct{ DB *sql.DB }
type User struct {
	ID    int64  `json:"id"`
	Email string `json:"email"`
}
type Purchase struct {
	ID       string    `json:"id"`
	Coin     string    `json:"coin"`
	Name     string    `json:"name"`
	Quantity float64   `json:"quantity"`
	Price    float64   `json:"price"`
	Date     time.Time `json:"date"`
	Version  int       `json:"version"`
}

func (a Accounts) Init(ctx context.Context) error {
	_, err := a.DB.ExecContext(ctx, schema)
	return err
}
func (a Accounts) Register(ctx context.Context, email string, salt, hash []byte) (User, error) {
	u := User{Email: email}
	err := a.DB.QueryRowContext(ctx, "INSERT INTO accounts(email,salt,password_hash) VALUES($1,$2,$3) RETURNING id", email, salt, hash).Scan(&u.ID)
	return u, err
}
func Duplicate(err error) bool { var pg *pq.Error; return errors.As(err, &pg) && pg.Code == "23505" }
func (a Accounts) Credentials(ctx context.Context, email string) (User, []byte, []byte, error) {
	u := User{Email: email}
	var salt, hash []byte
	err := a.DB.QueryRowContext(ctx, "SELECT id,salt,password_hash FROM accounts WHERE email=$1", email).Scan(&u.ID, &salt, &hash)
	return u, salt, hash, err
}
func (a Accounts) List(ctx context.Context, id int64) ([]Purchase, error) {
	rows, err := a.DB.QueryContext(ctx, "SELECT id,coin,name,quantity,price,purchased_at,version FROM purchases WHERE account_id=$1 ORDER BY purchased_at DESC,id", id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []Purchase{}
	for rows.Next() {
		var p Purchase
		if err := rows.Scan(&p.ID, &p.Coin, &p.Name, &p.Quantity, &p.Price, &p.Date, &p.Version); err != nil {
			return nil, err
		}
		items = append(items, p)
	}
	return items, rows.Err()
}
func (a Accounts) Add(ctx context.Context, owner int64, p Purchase) error {
	_, err := a.DB.ExecContext(ctx, "INSERT INTO purchases(id,account_id,coin,name,quantity,price,purchased_at) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING", p.ID, owner, p.Coin, p.Name, p.Quantity, p.Price, p.Date)
	if err != nil {
		return err
	}
	var exists bool
	return a.DB.QueryRowContext(ctx, "SELECT true FROM purchases WHERE id=$1 AND account_id=$2", p.ID, owner).Scan(&exists)
}
func (a Accounts) Change(ctx context.Context, owner int64, p Purchase, remove bool) (bool, error) {
	var result sql.Result
	var err error
	if remove {
		result, err = a.DB.ExecContext(ctx, "DELETE FROM purchases WHERE id=$1 AND account_id=$2 AND version=$3", p.ID, owner, p.Version)
	} else {
		result, err = a.DB.ExecContext(ctx, "UPDATE purchases SET quantity=$4,price=$5,version=version+1 WHERE id=$1 AND account_id=$2 AND version=$3", p.ID, owner, p.Version, p.Quantity, p.Price)
	}
	if err != nil {
		return false, err
	}
	n, err := result.RowsAffected()
	return n == 1, err
}
