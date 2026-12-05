process.env.NODE_ENV ??= "test";
process.env.PORT ??= "4000";
process.env.WEB_ORIGIN ??= "http://localhost:5173";
process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27017/ledgerline_test?replicaSet=rs0";
process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
process.env.JWT_ACCESS_SECRET ??= "test-access-secret-please-use-at-least-32-chars";
process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret-please-use-at-least-32-chars";
process.env.COOKIE_SECURE ??= "false";
