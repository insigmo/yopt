FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /yopt-server .

FROM alpine:3.21
RUN apk add --no-cache ca-certificates && adduser -D -u 10001 yopt \
 && mkdir /data && chown yopt /data
COPY --from=build /yopt-server /usr/local/bin/yopt-server
USER yopt
ENV YOPT_CATALOG=/data/catalog.json YOPT_ADDR=:9118
VOLUME /data
EXPOSE 9118
ENTRYPOINT ["yopt-server"]
