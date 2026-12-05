package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"time"
	"uni-js/market/internal/domain"
)

type Postgres struct{ DB *sql.DB }

func (p Postgres) Init(ctx context.Context) error {
	_, err := p.DB.ExecContext(ctx, `CREATE TABLE IF NOT EXISTS snapshots (
 resource text PRIMARY KEY,
 data jsonb NOT NULL,
 updated timestamptz NOT NULL
 )`)
	return err
}
func (p Postgres) Save(ctx context.Context, key string, s domain.Snapshot) error {
	_, err := p.DB.ExecContext(ctx, `INSERT INTO snapshots(resource,data,updated) VALUES ($1,$2,$3)
 ON CONFLICT(resource) DO UPDATE SET data=excluded.data, updated=excluded.updated`, key, string(s.Data), s.Updated)
	return err
}
func (p Postgres) Latest(ctx context.Context, key string) (domain.Snapshot, error) {
	var data []byte
	var updated time.Time
	err := p.DB.QueryRowContext(ctx, "SELECT data,updated FROM snapshots WHERE resource=$1", key).Scan(&data, &updated)
	return domain.Snapshot{Data: json.RawMessage(data), Updated: updated}, err
}
