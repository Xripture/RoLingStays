CREATE TABLE sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE limits (
  key TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL,
  until INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE profile_ratings (
  home TEXT NOT NULL,
  author TEXT NOT NULL,
  rating TEXT NOT NULL,
  updated INTEGER NOT NULL,
  PRIMARY KEY (home, author)
);
--> statement-breakpoint
CREATE TABLE comments (
  id TEXT PRIMARY KEY NOT NULL,
  home TEXT NOT NULL,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  edited INTEGER
);
--> statement-breakpoint
CREATE INDEX comments_home_date ON comments (home, created);
--> statement-breakpoint
CREATE TABLE reactions (
  home TEXT NOT NULL,
  target TEXT NOT NULL,
  author TEXT NOT NULL,
  symbol TEXT NOT NULL,
  PRIMARY KEY (home, target, author, symbol)
);
