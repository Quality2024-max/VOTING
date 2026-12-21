-- =====================================================================
--  Online Voting System — COMPLETE database setup (Aiven / MySQL)
--  Ek hi baar poori file ek saath chalao (Workbench: Execute All / Ctrl+Shift+Enter)
--  Isme: 1) database select  2) saari tables (BLO + voter photo ke saath)  3) Super Admin
-- =====================================================================

-- >>> Apne Aiven database ka naam yahan likho (Aiven me aksar defaultdb hota hai) <<<
CREATE DATABASE IF NOT EXISTS online_voting
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE online_voting;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- BLO (Block Level Officer): voters add/edit karta hai, live elections dekh sakta hai
CREATE TABLE IF NOT EXISTS blos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  blo_code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  area VARCHAR(150) NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_blo_code (blo_code),
  UNIQUE KEY uq_blo_email (email),
  UNIQUE KEY uq_blo_mobile (mobile)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS voters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voter_code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  email VARCHAR(150) NULL,
  dob DATE NULL,
  address VARCHAR(255) NULL,
  photo VARCHAR(255) NULL,
  blo_id INT NULL,
  status ENUM('pending','active','blocked') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_voter_code (voter_code),
  UNIQUE KEY uq_voter_mobile (mobile),
  KEY idx_voters_blo (blo_id),
  CONSTRAINT fk_voter_blo FOREIGN KEY (blo_id) REFERENCES blos(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS voter_credentials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voter_id INT NOT NULL,
  credential_id VARCHAR(1400) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  public_key TEXT CHARACTER SET ascii NOT NULL,
  counter BIGINT UNSIGNED NOT NULL DEFAULT 0,
  transports VARCHAR(100) NULL,
  label VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_used_at TIMESTAMP NULL,
  UNIQUE KEY uq_credential (credential_id),
  CONSTRAINT fk_cred_voter FOREIGN KEY (voter_id) REFERENCES voters(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS elections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NOT NULL,
  results_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Election members = is election ki eligible voter list
CREATE TABLE IF NOT EXISTS election_voters (
  election_id INT NOT NULL,
  voter_id INT NOT NULL,
  PRIMARY KEY (election_id, voter_id),
  CONSTRAINT fk_ev_election FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE,
  CONSTRAINT fk_ev_voter FOREIGN KEY (voter_id) REFERENCES voters(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS candidates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  election_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  party VARCHAR(120) NOT NULL,
  symbol VARCHAR(255) NULL,
  bio VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cand_election FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Kisne vote diya (sirf participation, kisko diya ye nahi)
CREATE TABLE IF NOT EXISTS vote_log (
  election_id INT NOT NULL,
  voter_id INT NOT NULL,
  voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (election_id, voter_id),
  CONSTRAINT fk_vl_election FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE,
  CONSTRAINT fk_vl_voter FOREIGN KEY (voter_id) REFERENCES voters(id)
) ENGINE=InnoDB;

-- Anonymous ballot (voter ka koi reference nahi) => ballot secrecy
CREATE TABLE IF NOT EXISTS ballots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  election_id INT NOT NULL,
  candidate_id INT NOT NULL,
  CONSTRAINT fk_b_election FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE,
  CONSTRAINT fk_b_candidate FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
--  Super Admin  (login: admin@example.com  /  password: Admin@12345)
--  Login ke baad password badal lena
-- =====================================================================
INSERT IGNORE INTO admins (name, email, password_hash)
VALUES (
  'Super Admin',
  'admin@example.com',
  '$2a$12$X76Vx6g/TdPsmXJtDmqA4OkIDPv4XqpHNk6VNiW2sPv/UUviF4.pi'
);

-- Check: ye chalao, 9 tables dikhni chahiye aur admin ki 1 row
SHOW TABLES;
SELECT id, name, email FROM admins;