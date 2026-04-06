STACK_MAKE := $(MAKE) -C ../server/stack

.PHONY: help dev docker-dev docker-dev-down docker-build docker-buildx-push vps-update

help:
	@echo "Legacy wrapper. Use server/stack/Makefile when possible."
	@echo "Examples:"
	@echo "  make -C ../server/stack web-dev"
	@echo "  make -C ../server/stack web-image-build"
	@echo "  make -C ../server/stack deploy"

dev:
	$(STACK_MAKE) web-dev

docker-dev:
	docker compose -f docker-compose.dev.yml up --build

docker-dev-down:
	docker compose -f docker-compose.dev.yml down

docker-build:
	$(STACK_MAKE) web-image-build

docker-buildx-push:
	$(STACK_MAKE) web-image-push

vps-update:
	$(STACK_MAKE) deploy
