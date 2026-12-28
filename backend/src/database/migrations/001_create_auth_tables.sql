CREATE TYPE tp_acc_role AS ENUM ('ADMIN', 'LECTURER', 'STUDENT');
CREATE TYPE tp_acc_status AS ENUM ('ACTIVE', 'LOCKED');

CREATE TABLE accounts (
    id TEXT PRIMARY KEY,
    -- email TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    password TEXT NOT NULL,
    role tp_acc_role NOT NULL,
    status tp_acc_status NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMPTZ,
    failed_login_count INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_password_change TIMESTAMPTZ
);

CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    account_id TEXT NOT NULL,
    jti UUID NOT NULL UNIQUE,
    refresh_token TEXT NOT NULL,
    device_info TEXT,
    ip_address TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_session_account FOREIGN KEY (account_id) 
        REFERENCES accounts(id) ON DELETE CASCADE
);

CREATE TABLE password_restore_tokens (
    account_id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    attempt_count  INT NOT NULL DEFAULT 0,
    ip_address TEXT,
    
    CONSTRAINT fk_restore_account FOREIGN KEY (account_id) 
        REFERENCES accounts(id) ON DELETE CASCADE
);