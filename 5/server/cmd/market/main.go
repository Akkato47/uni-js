package main

import (
	"context"
	"database/sql"
	_ "github.com/lib/pq"
	"github.com/redis/go-redis/v9"
	"log"
	"net/http"
	"os"
	"time"
	"uni-js/market/internal/platform/coingecko"
	"uni-js/market/internal/platform/yandex"
	"uni-js/market/internal/repository"
	"uni-js/market/internal/service"
	"uni-js/market/internal/transport"
)

func run() error {
	db, err := sql.Open("postgres", os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close()
	history := repository.Postgres{DB: db}
	if err := history.Init(context.Background()); err != nil {
		return err
	}
	redisClient := redis.NewClient(&redis.Options{Addr: os.Getenv("REDIS_ADDR"), DialTimeout: time.Second, ReadTimeout: time.Second, MaxRetries: -1})
	defer redisClient.Close()
	market := service.Market{Source: coingecko.Client{HTTP: &http.Client{Timeout: 10 * time.Second}, DemoKey: os.Getenv("COINGECKO_DEMO_API_KEY")}, Cache: repository.Redis{Client: redisClient}, History: history}
	accounts := repository.Accounts{DB: db}
	if err := accounts.Init(context.Background()); err != nil {
		return err
	}
	mux := http.NewServeMux()
	transport.RegisterAccounts(mux, accounts, yandex.Client{
		ID: os.Getenv("YANDEX_CLIENT_ID"), Secret: os.Getenv("YANDEX_CLIENT_SECRET"),
		Callback: os.Getenv("YANDEX_REDIRECT_URI"), HTTP: &http.Client{Timeout: 10 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }},
	})
	mux.Handle("/", transport.NewHandler(&market))
	server := http.Server{Addr: ":8080", Handler: mux, ReadHeaderTimeout: 5 * time.Second}
	return server.ListenAndServe()
}
func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}
