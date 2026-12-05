package domain

import (
	"encoding/json"
	"errors"
	"time"
)

type Resource struct {
	Path string
	TTL  time.Duration
}
type Snapshot struct {
	Data    json.RawMessage `json:"data"`
	Updated time.Time       `json:"updated"`
	Warning string          `json:"warning,omitempty"`
}

var ErrRateLimited = errors.New("CoinGecko временно ограничил запросы.")
