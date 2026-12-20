USE wyverndex_db;

INSERT INTO users (username, email, password_hash, role, favorite_weapon) VALUES
('GuildAdmin', 'admin@wyverndex.com', '$2b$10$SCE7VZWErr0QYdYGlnyC9.DjD7fpA9t.ZnlkkKqnRu5UF6rf0NA.W', 'ADMIN', 'Great Sword'),
('HunterRangga', 'hunter@wyverndex.com', '$2b$10$SCE7VZWErr0QYdYGlnyC9.DjD7fpA9t.ZnlkkKqnRu5UF6rf0NA.W', 'HUNTER', 'Long Sword');

INSERT INTO game_series (title, release_year, description) VALUES
('Monster Hunter: World', 2018, 'Ekspedisi New World bersama Fifth Fleet dengan ekosistem terbuka.'),
('Monster Hunter Rise', 2021, 'Berburu cepat di Kamura Village menggunakan Wirebug dan Palamute.'),
('Monster Hunter Wilds', 2025, 'Generasi baru dengan bioma dinamis dan cuaca ekstrem di Forbidden Lands.');

INSERT INTO monsters (series_id, name, species_type, element_weakness, ailment_weakness, habitat, danger_level, image_url) VALUES
(1, 'Rathalos', 'Flying Wyvern', 'Dragon, Thunder', 'Flash Pod, Paralysis', 'Ancient Forest', 6, NULL),
(2, 'Magnamalo', 'Fanged Wyvern', 'Water, Thunder', 'Blast, Flash Pod', 'Shrine Ruins', 7, NULL),
(3, 'Arkveld', 'Flying Wyvern', 'Dragon', 'Paralysis, Sleep', 'Windward Plains', 8, NULL),
(3, 'Rey Dau', 'Flying Wyvern', 'Ice, Water', 'Flash Pod, Poison', 'Windward Plains', 7, NULL);

INSERT INTO hunt_loadouts (user_id, monster_id, loadout_name, recommended_weapon, item_pouch_list, canteen_food_buff) VALUES
(2, 1, 'Anti-Rathalos Setup', 'Long Sword', 'Mega Potion, Flash Pod, Antidote, Shock Trap', 'Attack Up (L)');

INSERT INTO hunt_logs (user_id, monster_id, weapon_used, clear_time, hunt_status, strategy_notes, local_proof_image_path) VALUES
(2, 1, 'Long Sword', '08:45', 'SLAYED', 'Gunakan Flash Pod saat Rathalos terbang tinggi.', NULL);