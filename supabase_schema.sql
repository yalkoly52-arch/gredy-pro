-- =========================================================================
-- GREEDY CAT ONLINE — COMPLETE POSTGRESQL / SUPABASE DATABASE SCHEMA & RLS
-- =========================================================================

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  uid TEXT PRIMARY KEY,
  player_id TEXT UNIQUE NOT NULL CHECK (player_id ~ '^GC-[0-9]{8}$'),
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  is_online BOOLEAN DEFAULT false,
  is_suspended BOOLEAN DEFAULT false,
  last_seen TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. wallets
CREATE TABLE IF NOT EXISTS public.wallets (
  uid TEXT PRIMARY KEY REFERENCES public.profiles(uid) ON DELETE CASCADE,
  player_id TEXT UNIQUE NOT NULL,
  balance BIGINT NOT NULL DEFAULT 5000 CHECK (balance >= 0),
  total_won BIGINT NOT NULL DEFAULT 0,
  total_lost BIGINT NOT NULL DEFAULT 0,
  rounds_played INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  transaction_id TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  player_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('bet', 'win', 'admin_add', 'admin_deduct', 'coin_request', 'daily_bonus')),
  amount BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  reason TEXT NOT NULL,
  executed_by TEXT NOT NULL DEFAULT 'SYSTEM',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. game_rounds
CREATE TABLE IF NOT EXISTS public.game_rounds (
  round_id TEXT PRIMARY KEY,
  round_number INTEGER NOT NULL,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  player_id TEXT NOT NULL,
  winning_item TEXT NOT NULL CHECK (winning_item IN ('tomato', 'pepper', 'carrot', 'corn', 'fish', 'cow', 'shrimp', 'chick', 'salad', 'pizza')),
  multiplier INTEGER NOT NULL,
  total_bet BIGINT NOT NULL,
  total_win BIGINT NOT NULL,
  net_profit BIGINT NOT NULL,
  bets_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. bets
CREATE TABLE IF NOT EXISTS public.bets (
  bet_id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL REFERENCES public.game_rounds(round_id) ON DELETE CASCADE,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  food_id TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  multiplier INTEGER NOT NULL,
  won_amount BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. admin_users
CREATE TABLE IF NOT EXISTS public.admin_users (
  admin_uid TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'SUPER_ADMIN',
  two_factor_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. admin_logs
CREATE TABLE IF NOT EXISTS public.admin_logs (
  log_id TEXT PRIMARY KEY,
  admin_uid TEXT NOT NULL,
  action TEXT NOT NULL,
  target_player_id TEXT,
  details TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. game_settings
CREATE TABLE IF NOT EXISTS public.game_settings (
  setting_key TEXT PRIMARY KEY,
  salad_chance NUMERIC NOT NULL DEFAULT 3.5,
  pizza_chance NUMERIC NOT NULL DEFAULT 1.5,
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  min_bet INTEGER NOT NULL DEFAULT 10,
  max_bet INTEGER NOT NULL DEFAULT 50000,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 9. friend_requests
CREATE TABLE IF NOT EXISTS public.friend_requests (
  request_id TEXT PRIMARY KEY,
  from_uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  from_player_id TEXT NOT NULL,
  to_uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  to_player_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 10. friendships
CREATE TABLE IF NOT EXISTS public.friendships (
  friendship_id TEXT PRIMARY KEY,
  user_uid_1 TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  user_uid_2 TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 11. conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  conversation_id TEXT PRIMARY KEY,
  last_message TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 12. conversation_members
CREATE TABLE IF NOT EXISTS public.conversation_members (
  conversation_id TEXT NOT NULL REFERENCES public.conversations(conversation_id) ON DELETE CASCADE,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  unread_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conversation_id, uid)
);

-- 13. messages
CREATE TABLE IF NOT EXISTS public.messages (
  message_id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES public.conversations(conversation_id) ON DELETE CASCADE,
  sender_uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  receiver_uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  text TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 14. call_sessions
CREATE TABLE IF NOT EXISTS public.call_sessions (
  call_id TEXT PRIMARY KEY,
  caller_uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  callee_uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'connected', 'rejected', 'ended')),
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- 15. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  notification_id TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('wallet', 'support', 'friend', 'system')),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 16. support_tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  ticket_id TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  details TEXT NOT NULL,
  attachment_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 17. support_messages
CREATE TABLE IF NOT EXISTS public.support_messages (
  message_id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES public.support_tickets(ticket_id) ON DELETE CASCADE,
  sender_uid TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('player', 'admin')),
  message_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 18. coin_requests
CREATE TABLE IF NOT EXISTS public.coin_requests (
  request_id TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES public.profiles(uid) ON DELETE CASCADE,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_reply TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Players can NEVER read or modify another player's wallet
CREATE POLICY "Wallet owner read only" ON public.wallets
  FOR SELECT USING (auth.uid()::text = uid);

CREATE POLICY "Transactions owner read only" ON public.transactions
  FOR SELECT USING (auth.uid()::text = uid);

CREATE POLICY "Coin requests owner read and insert pending" ON public.coin_requests
  FOR SELECT USING (auth.uid()::text = uid);
