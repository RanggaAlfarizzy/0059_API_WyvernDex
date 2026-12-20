CREATE DATABASE IF NOT EXISTS wyverndex_db;
USE wyverndex_db;

-- 6.1.1 Tabel users
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'HUNTER') NOT NULL DEFAULT 'HUNTER',
    favorite_weapon VARCHAR(50) DEFAULT 'Great Sword',
    refresh_token TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6.1.2 Tabel game_series
CREATE TABLE game_series (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    release_year INT NOT NULL,
    description TEXT NULL
);

-- 6.1.3 Tabel monsters
CREATE TABLE monsters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    series_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    species_type VARCHAR(50) NOT NULL,
    element_weakness VARCHAR(100) NOT NULL,
    ailment_weakness VARCHAR(100) NOT NULL,
    habitat VARCHAR(100) NOT NULL,
    danger_level INT DEFAULT 5,
    image_url VARCHAR(255) NULL,
    FOREIGN KEY (series_id) REFERENCES game_series(id) ON DELETE CASCADE
);

-- 6.1.4 Tabel hunt_loadouts
CREATE TABLE hunt_loadouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    monster_id INT NOT NULL,
    loadout_name VARCHAR(100) NOT NULL,
    recommended_weapon VARCHAR(50) NOT NULL,
    item_pouch_list TEXT NOT NULL,
    canteen_food_buff VARCHAR(100) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (monster_id) REFERENCES monsters(id) ON DELETE CASCADE
);

-- 6.1.5 Tabel hunt_logs
CREATE TABLE hunt_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    monster_id INT NOT NULL,
    weapon_used VARCHAR(50) NOT NULL,
    clear_time VARCHAR(10) NOT NULL,
    hunt_status ENUM('SLAYED', 'CAPTURED') NOT NULL,
    strategy_notes TEXT NULL,
    local_proof_image_path VARCHAR(255) NULL,
    hunted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (monster_id) REFERENCES monsters(id) ON DELETE CASCADE
);