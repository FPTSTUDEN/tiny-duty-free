CREATE TABLE meri_rate_limits (
  key TEXT NOT NULL,
  bucket TEXT NOT NULL CHECK (bucket IN ('chat', 'track')),
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, bucket, window_start)
);
