FROM node:22-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ .
RUN npm run build

FROM golang:1.25-alpine AS api
WORKDIR /src
COPY server/go.* ./
RUN go mod download
COPY server/ .
RUN CGO_ENABLED=0 go build -o /market ./cmd/market

FROM alpine:3.22
RUN apk add --no-cache ca-certificates
WORKDIR /app
COPY --from=api /market /app/market
COPY --from=web /web/dist /app/public
USER nobody
EXPOSE 8080
CMD ["/app/market"]
