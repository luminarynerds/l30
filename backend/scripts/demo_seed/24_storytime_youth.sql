-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 24_storytime_youth.sql - Storytime & Youth Services
-- =============================================================================
-- Depends on: 02_users (staff: Rachel Kim=9, Marcus Jackson=10; patrons: 16-210, children: 204-210)
-- Tables: storytime_series, storytime_themes, storytime_songs, storytime_rhymes,
--         storytime_crafts, storytime_books, storytime_sessions, storytime_attendance
-- =============================================================================

BEGIN;

-- Reset sequences
ALTER SEQUENCE storytime_series_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_themes_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_songs_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_rhymes_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_crafts_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_books_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_sessions_id_seq RESTART WITH 1;
ALTER SEQUENCE storytime_attendance_id_seq RESTART WITH 1;

-- Clean existing data (child tables first)
DELETE FROM storytime_attendance;
DELETE FROM storytime_sessions;
DELETE FROM storytime_themes;
DELETE FROM storytime_books;
DELETE FROM storytime_songs;
DELETE FROM storytime_rhymes;
DELETE FROM storytime_crafts;
DELETE FROM storytime_series;

-- =============================================================================
-- STORYTIME SONGS (8 rows)
-- =============================================================================

INSERT INTO storytime_songs (id, title, composer, lyricist, lyrics, melody_description, age_groups, themes, movement_suggestions, times_used, last_used_date, librarian_notes) VALUES
(1, 'Wheels on the Bus', 'Verna Hills', 'Verna Hills',
 'The wheels on the bus go round and round, round and round, round and round. The wheels on the bus go round and round, all through the town.',
 'Simple repetitive melody, easy for toddlers to follow',
 ARRAY['babies','toddlers','twos','threes'], ARRAY['community helpers','transportation'],
 'Roll hands for wheels, swish arms for wipers, open/close hands for doors',
 14, CURRENT_DATE - INTERVAL '7 days', 'All-time favorite. Kids never get tired of it.'),

(2, 'If You''re Happy and You Know It', NULL, NULL,
 'If you''re happy and you know it, clap your hands! If you''re happy and you know it, clap your hands! If you''re happy and you know it, and you really want to show it, if you''re happy and you know it, clap your hands!',
 'Upbeat, call-and-response style',
 ARRAY['toddlers','twos','threes','fours','preschool'], ARRAY['feelings','emotions'],
 'Clap hands, stomp feet, shout hooray -- add new actions each verse',
 12, CURRENT_DATE - INTERVAL '14 days', 'Great transition song between books.'),

(3, 'Old MacDonald Had a Farm', NULL, NULL,
 'Old MacDonald had a farm, E-I-E-I-O! And on his farm he had a cow, E-I-E-I-O! With a moo-moo here and a moo-moo there...',
 'Traditional folk melody, very singable',
 ARRAY['babies','toddlers','twos','threes','fours'], ARRAY['animals','farm'],
 'Use animal puppets or felt board pieces for each verse',
 10, CURRENT_DATE - INTERVAL '21 days', 'Use the farm animal puppet set from the supply closet.'),

(4, 'Head, Shoulders, Knees and Toes', NULL, NULL,
 'Head, shoulders, knees and toes, knees and toes. Head, shoulders, knees and toes, knees and toes. And eyes and ears and mouth and nose. Head, shoulders, knees and toes, knees and toes.',
 'Fast-paced action song, speeds up each round',
 ARRAY['toddlers','twos','threes','fours','preschool'], ARRAY['body','movement'],
 'Touch each body part as named; speed up with each repetition',
 8, CURRENT_DATE - INTERVAL '14 days', 'Good warm-up song. Caregivers love it too.'),

(5, 'Five Little Ducks', NULL, NULL,
 'Five little ducks went out one day, over the hill and far away. Mother duck said quack quack quack quack, but only four little ducks came back.',
 'Counting-down melody, gentle and sweet',
 ARRAY['babies','toddlers','twos','threes'], ARRAY['animals','counting'],
 'Hold up fingers and count down; waddle like ducks',
 9, CURRENT_DATE - INTERVAL '7 days', 'Perfect for the duck puppets. Kids love the reunion at the end.'),

(6, 'Itsy Bitsy Spider', NULL, NULL,
 'The itsy bitsy spider climbed up the water spout. Down came the rain and washed the spider out. Out came the sun and dried up all the rain, and the itsy bitsy spider climbed up the spout again.',
 'Classic fingerplay melody, very well known',
 ARRAY['babies','toddlers','twos'], ARRAY['weather','animals','bugs'],
 'Finger-climbing motion, rain fingers down, sun arms overhead',
 15, CURRENT_DATE - INTERVAL '3 days', 'Most requested song for baby storytime.'),

(7, 'The More We Get Together', NULL, NULL,
 'The more we get together, together, together, the more we get together, the happier we''ll be. For your friends are my friends and my friends are your friends. The more we get together, the happier we''ll be.',
 'Gentle swaying melody, good opening song',
 ARRAY['toddlers','twos','threes','fours','preschool','families'], ARRAY['community','feelings','friendship'],
 'Sway side to side; point to friends during verse',
 11, CURRENT_DATE - INTERVAL '7 days', 'Great opening song to settle the group.'),

(8, 'Baby Shark', 'Pinkfong', NULL,
 'Baby shark, doo doo doo doo doo doo. Baby shark, doo doo doo doo doo doo. Mommy shark, doo doo doo doo doo doo...',
 'Catchy pop melody, extremely popular with kids',
 ARRAY['babies','toddlers','twos','threes','fours'], ARRAY['animals','under the sea','ocean'],
 'Hand motions get bigger with each family member; snap for the end',
 18, CURRENT_DATE - INTERVAL '3 days', 'Use sparingly or it takes over the whole session.');

-- =============================================================================
-- STORYTIME RHYMES (6 rows)
-- =============================================================================

INSERT INTO storytime_rhymes (id, title, author, text, hand_motions_description, age_groups, themes, motor_skill_level, times_used, last_used_date, librarian_notes) VALUES
(1, 'Twinkle Twinkle Little Star', NULL,
 'Twinkle, twinkle, little star, how I wonder what you are. Up above the world so high, like a diamond in the sky. Twinkle, twinkle, little star, how I wonder what you are.',
 'Open and close hands for twinkling; point up high; make diamond shape with fingers',
 ARRAY['babies','toddlers','twos','threes'], ARRAY['weather','nighttime','space'],
 'fine', 16, CURRENT_DATE - INTERVAL '3 days', 'Perfect closing rhyme. Calms the group down before goodbye.'),

(2, 'Open Shut Them', NULL,
 'Open, shut them. Open, shut them. Give a little clap, clap, clap. Open, shut them. Open, shut them. Put them in your lap, lap, lap.',
 'Open hands wide, then close to fists; clap on "clap"; put hands in lap at end',
 ARRAY['babies','toddlers','twos'], ARRAY['body','movement'],
 'fine', 14, CURRENT_DATE - INTERVAL '7 days', 'Best opening fingerplay for babies. Gets attention fast.'),

(3, 'Two Little Blackbirds', NULL,
 'Two little blackbirds sitting on a hill. One named Jack, one named Jill. Fly away, Jack! Fly away, Jill! Come back, Jack! Come back, Jill!',
 'Hold up index fingers as birds; hide behind back for flying away; bring back for return',
 ARRAY['babies','toddlers','twos','threes'], ARRAY['animals','birds'],
 'fine', 10, CURRENT_DATE - INTERVAL '14 days', 'Simple enough for the youngest ones. Great peek-a-boo element.'),

(4, 'Five Little Monkeys', NULL,
 'Five little monkeys jumping on the bed. One fell off and bumped his head. Mama called the doctor and the doctor said, no more monkeys jumping on the bed!',
 'Hold up five fingers, count down; bounce hand for jumping; wag finger for doctor',
 ARRAY['toddlers','twos','threes','fours'], ARRAY['animals','counting','feelings'],
 'fine', 11, CURRENT_DATE - INTERVAL '14 days', 'Kids love counting down. Good for number recognition.'),

(5, 'Round and Round the Garden', NULL,
 'Round and round the garden, like a teddy bear. One step, two step, tickle you under there!',
 'Trace circle on child''s palm; walk fingers up arm; tickle under chin',
 ARRAY['babies','toddlers'], ARRAY['animals','body'],
 'fine', 13, CURRENT_DATE - INTERVAL '7 days', 'Wonderful bonding rhyme for caregiver-baby pairs.'),

(6, 'Pat-a-Cake', NULL,
 'Pat-a-cake, pat-a-cake, baker''s man. Bake me a cake as fast as you can. Pat it, and prick it, and mark it with B. And put it in the oven for baby and me!',
 'Clap hands together with partner; mime patting, pricking, and writing letter; slide into oven',
 ARRAY['babies','toddlers','twos'], ARRAY['community helpers','food'],
 'fine', 12, CURRENT_DATE - INTERVAL '10 days', 'Customize the letter for each child''s name initial.');

-- =============================================================================
-- STORYTIME CRAFTS (6 rows)
-- =============================================================================

INSERT INTO storytime_crafts (id, title, description, age_groups, themes, complexity, step_by_step_instructions, estimated_time_minutes, required_supplies, optional_supplies, supplies_cost_estimate, times_used, last_used_date, librarian_notes, success_tips, cleanup_notes) VALUES
(1, 'Paper Plate Animals', 'Decorate a paper plate to look like your favorite animal using paint, googly eyes, and construction paper.',
 ARRAY['twos','threes','fours','preschool'], ARRAY['animals'],
 'simple',
 '1. Give each child a paper plate. 2. Let them choose an animal. 3. Paint the plate the animal color. 4. Glue on eyes, ears, and nose from pre-cut shapes. 5. Add yarn whiskers or feathers as desired.',
 15, ARRAY['paper plates','tempera paint','googly eyes','glue sticks','pre-cut construction paper shapes'],
 ARRAY['yarn','feathers','pipe cleaners','markers'],
 3.50, 8, CURRENT_DATE - INTERVAL '21 days', 'Pre-cut all shapes before the session. Saves 10 minutes.',
 'Have wet wipes ready. Put smocks on before painting.', 'Lay newspaper on tables beforehand. Paint washes off laminate easily.'),

(2, 'Feelings Faces', 'Draw or stamp different emotions on paper circles to make a feelings wheel.',
 ARRAY['threes','fours','fives_and_up','preschool'], ARRAY['feelings','emotions'],
 'simple',
 '1. Give each child a large paper circle divided into sections. 2. Discuss different feelings. 3. Draw or stamp a face for each feeling. 4. Label with feeling words. 5. Add a spinner arrow with a brad.',
 10, ARRAY['large paper circles','crayons','emotion stamps','ink pads','brads'],
 ARRAY['stickers','markers'],
 2.00, 5, CURRENT_DATE - INTERVAL '35 days', 'Great tie-in with feelings books. Parents love this one.',
 'Pre-divide the circles into sections. Have example faces posted.', 'Minimal cleanup -- just collect crayons and stamps.'),

(3, 'Rainbow Fish Collage', 'Create a sparkly fish using tissue paper and aluminum foil scales.',
 ARRAY['twos','threes','fours','preschool'], ARRAY['under the sea','colors','sharing'],
 'simple',
 '1. Give each child a fish outline on cardstock. 2. Tear tissue paper into small pieces. 3. Glue tissue paper pieces onto the fish. 4. Add one shiny foil scale. 5. Glue on a googly eye.',
 12, ARRAY['fish outline cardstock','tissue paper squares','aluminum foil squares','glue sticks','googly eyes'],
 ARRAY['glitter glue','sequins'],
 2.50, 6, CURRENT_DATE - INTERVAL '28 days', 'Ties in perfectly with Rainbow Fish read-aloud. Talk about sharing the shiny scale.',
 'Pre-cut foil squares. Tissue paper tearing is good fine motor practice.', 'Tissue paper bits get everywhere. Sweep after.'),

(4, 'Weather Wheel', 'Make a spinning weather wheel showing sun, rain, clouds, and snow.',
 ARRAY['threes','fours','fives_and_up','preschool'], ARRAY['weather','seasons'],
 'moderate',
 '1. Give each child a paper plate divided into 4 sections. 2. Draw/color sun in one section, rain in another, clouds, and snow. 3. Attach a spinner arrow with a brad. 4. Spin each morning to check the weather!',
 15, ARRAY['paper plates','crayons','brads','cardstock arrows','cotton balls'],
 ARRAY['stickers','blue glitter for rain'],
 2.00, 4, CURRENT_DATE - INTERVAL '42 days', 'Good STEM tie-in. Talk about what we see outside today.',
 'Pre-poke holes in plates for the brads.', 'Easy cleanup. Collect crayons.'),

(5, 'Community Helper Hats', 'Make simple paper hats for different community helpers -- firefighter, mail carrier, chef.',
 ARRAY['threes','fours','fives_and_up','preschool','school_age'], ARRAY['community helpers','careers'],
 'moderate',
 '1. Choose a community helper. 2. Fold a large piece of construction paper into a hat shape. 3. Decorate with pre-cut badge, cross, or chef hat details. 4. Staple to fit child''s head. 5. Role play!',
 15, ARRAY['large construction paper','pre-cut decorations','stapler','crayons','stickers'],
 ARRAY['glitter','foam shapes'],
 3.00, 3, CURRENT_DATE - INTERVAL '56 days', 'Staff does the stapling. Kids love wearing these home.',
 'Pre-fold hats for the younger kids. Have a few ready-made as examples.', 'Paper scraps on the floor. Quick sweep.'),

(6, 'Color Mixing Magic', 'Use primary color paints to discover what happens when you mix them together.',
 ARRAY['twos','threes','fours','preschool'], ARRAY['colors','science'],
 'simple',
 '1. Give each child a white paper with three circles. 2. Put a dot of red, blue, or yellow in each circle. 3. Fold paper in half and press. 4. Open to see new colors! 5. Talk about what colors you made.',
 10, ARRAY['white cardstock','tempera paint (red, blue, yellow)','smocks'],
 ARRAY['glitter','extra paper for free painting'],
 1.50, 7, CURRENT_DATE - INTERVAL '14 days', 'Pure magic for the 2-3 year olds. Genuine wonder on their faces.',
 'Use thick paint so it doesn''t run. Smocks are mandatory.', 'Paint cleanup takes 5 extra minutes. Have paper towels ready.');

-- =============================================================================
-- STORYTIME BOOKS (15 rows)
-- =============================================================================

INSERT INTO storytime_books (id, title, author, illustrator, isbn, description, age_groups, page_count, library_call_number, is_in_collection, times_read, last_read_date, average_rating, librarian_notes) VALUES
(1, 'Brown Bear, Brown Bear, What Do You See?', 'Bill Martin Jr.', 'Eric Carle', '9780805047905',
 'A classic call-and-response picture book featuring colorful animals.',
 ARRAY['babies','toddlers','twos','threes'], 28, 'E MAR', true, 22, CURRENT_DATE - INTERVAL '7 days', 4.9,
 'Indestructible. Kids chant along by the second read. Board book copy holds up great.'),

(2, 'Goodnight Moon', 'Margaret Wise Brown', 'Clement Hurd', '9780064430173',
 'A little bunny says goodnight to everything in the great green room.',
 ARRAY['babies','toddlers','twos'], 32, 'E BRO', true, 18, CURRENT_DATE - INTERVAL '14 days', 4.8,
 'Best bedtime storytime closer. Whisper the last pages.'),

(3, 'The Very Hungry Caterpillar', 'Eric Carle', 'Eric Carle', '9780399226908',
 'A caterpillar eats through a week of food before becoming a butterfly.',
 ARRAY['toddlers','twos','threes','fours'], 26, 'E CAR', true, 20, CURRENT_DATE - INTERVAL '7 days', 5.0,
 'Use the felt board pieces with this one. Kids love poking fingers through the holes.'),

(4, 'Where the Wild Things Are', 'Maurice Sendak', 'Maurice Sendak', '9780064431781',
 'Max sails to the land of the Wild Things and becomes their king.',
 ARRAY['threes','fours','fives_and_up','preschool'], 48, 'E SEN', true, 12, CURRENT_DATE - INTERVAL '21 days', 4.7,
 'Great for feelings theme. Talk about big emotions and coming home.'),

(5, 'Chicka Chicka Boom Boom', 'Bill Martin Jr.', 'Lois Ehlert', '9781442450707',
 'Letters of the alphabet race up the coconut tree.',
 ARRAY['twos','threes','fours','preschool'], 36, 'E MAR', true, 15, CURRENT_DATE - INTERVAL '14 days', 4.8,
 'Rhythm is everything. Practice the cadence before reading aloud.'),

(6, 'Dear Zoo', 'Rod Campbell', 'Rod Campbell', '9781416947370',
 'A child writes to the zoo asking for a pet, and they keep sending the wrong ones.',
 ARRAY['babies','toddlers','twos','threes'], 18, 'E CAM', true, 16, CURRENT_DATE - INTERVAL '7 days', 4.6,
 'Lift-the-flap format. Kids yell out guesses. Board book copy is essential.'),

(7, 'The Snowy Day', 'Ezra Jack Keats', 'Ezra Jack Keats', '9780140501827',
 'Peter explores his neighborhood after the first snowfall.',
 ARRAY['twos','threes','fours','preschool'], 32, 'E KEA', true, 8, CURRENT_DATE - INTERVAL '60 days', 4.9,
 'Perfect for winter weather theme. Pair with cotton ball snow craft.'),

(8, 'Llama Llama Red Pajama', 'Anna Dewdney', 'Anna Dewdney', '9780670059836',
 'Baby Llama wants Mama Llama at bedtime.',
 ARRAY['toddlers','twos','threes'], 40, 'E DEW', true, 14, CURRENT_DATE - INTERVAL '14 days', 4.7,
 'Great for feelings/separation anxiety theme. Reassuring ending.'),

(9, 'Pete the Cat: I Love My White Shoes', 'Eric Litwin', 'James Dean', '9780061906220',
 'Pete walks along singing about his white shoes that keep changing color.',
 ARRAY['twos','threes','fours','preschool'], 40, 'E LIT', true, 13, CURRENT_DATE - INTERVAL '21 days', 4.5,
 'Sing-along book. Use the Pete the Cat song track from the CD.'),

(10, 'Corduroy', 'Don Freeman', 'Don Freeman', '9780140501735',
 'A stuffed bear in a department store searches for his lost button.',
 ARRAY['threes','fours','fives_and_up','preschool'], 32, 'E FRE', true, 9, CURRENT_DATE - INTERVAL '28 days', 4.8,
 'Themes of friendship and belonging. Bring a corduroy bear as a prop.'),

(11, 'Swimmy', 'Leo Lionni', 'Leo Lionni', '9780399555503',
 'A clever little fish finds a way for his friends to swim safely in the big ocean.',
 ARRAY['threes','fours','fives_and_up','preschool'], 32, 'E LIO', true, 6, CURRENT_DATE - INTERVAL '28 days', 4.6,
 'Perfect for Under the Sea theme. Teamwork message.'),

(12, 'The Rainbow Fish', 'Marcus Pfister', 'Marcus Pfister', '9781558585362',
 'The most beautiful fish in the ocean learns that sharing makes you happy.',
 ARRAY['threes','fours','fives_and_up','preschool'], 32, 'E PFI', true, 10, CURRENT_DATE - INTERVAL '28 days', 4.4,
 'Pair with Rainbow Fish collage craft. Foil scale giveaway always a hit.'),

(13, 'Freight Train', 'Donald Crews', 'Donald Crews', '9780688117016',
 'A colorful freight train moves across the pages -- red caboose, orange tank car, and more.',
 ARRAY['babies','toddlers','twos','threes'], 24, 'E CRE', true, 11, CURRENT_DATE - INTERVAL '21 days', 4.5,
 'Great for colors theme. Simple text, bold illustrations. Babies love it.'),

(14, 'Officer Buckle and Gloria', 'Peggy Rathmann', 'Peggy Rathmann', '9780399226168',
 'A police officer and his dog teach safety tips at schools.',
 ARRAY['fours','fives_and_up','preschool','school_age'], 40, 'E RAT', true, 5, CURRENT_DATE - INTERVAL '56 days', 4.7,
 'Community helpers theme. Caldecott winner. The dog steals the show.'),

(15, 'Caps for Sale', 'Esphyr Slobodkina', 'Esphyr Slobodkina', '9780064431439',
 'A cap peddler takes a nap under a tree and wakes to find monkeys have stolen his caps.',
 ARRAY['twos','threes','fours','preschool'], 48, 'E SLO', true, 7, CURRENT_DATE - INTERVAL '35 days', 4.6,
 'Interactive -- kids love shaking their fingers at the monkeys. Stack real hats for a prop.');

-- =============================================================================
-- STORYTIME SERIES (3 rows)
-- =============================================================================

INSERT INTO storytime_series (id, title, description, series_type, primary_age_group, secondary_age_groups, location, day_of_week, start_time, duration_minutes, max_capacity, primary_leader_id, secondary_leader_ids, start_date, end_date, is_active, is_registration_required, is_virtual) VALUES
(1, 'Baby Bounce', 'Songs, rhymes, and board books for babies and toddlers with their caregivers. A gentle introduction to the library for our youngest patrons.',
 'weekly', 'babies', ARRAY['toddlers','twos'],
 'Children''s Room, Main Library', 'Tuesday', '10:00', 25, 20,
 9, ARRAY[]::integer[], '2026-01-07', '2026-06-30', true, false, false),

(2, 'Preschool Storytime', 'Stories, songs, and a craft for ages 3-5. Build early literacy skills through interactive read-alouds and creative activities.',
 'weekly', 'preschool', ARRAY['threes','fours','fives_and_up'],
 'Children''s Room, Main Library', 'Wednesday', '10:30', 35, 25,
 9, ARRAY[]::integer[], '2026-01-08', '2026-06-30', true, false, false),

(3, 'Family Storytime', 'Stories, songs, and fun for the whole family! All ages welcome. Siblings, grandparents, and caregivers encouraged to join.',
 'weekly', 'families', ARRAY['toddlers','twos','threes','fours','fives_and_up','school_age'],
 'Children''s Room, Main Library', 'Saturday', '10:00', 30, 30,
 9, ARRAY[10]::integer[], '2026-01-11', '2026-06-30', true, false, false);

-- =============================================================================
-- STORYTIME THEMES (6 rows, 2 per series)
-- =============================================================================

INSERT INTO storytime_themes (id, series_id, title, description, theme_color, learning_objectives, discussion_points, song_ids, rhyme_ids, craft_ids, times_used, last_used_date) VALUES
(1, 1, 'Animals', 'Animal sounds, movements, and babies -- perfect for little ones learning about the world around them.',
 '#4CAF50', 'Identify common animals and their sounds; practice animal movements',
 ARRAY['What sound does a cow make?','Can you walk like a penguin?','What animals live on a farm?'],
 ARRAY[3,5], ARRAY[3], ARRAY[1], 4, CURRENT_DATE - INTERVAL '21 days'),

(2, 1, 'Weather', 'Rain, sun, snow, and wind -- exploring weather through songs and stories.',
 '#2196F3', 'Name different types of weather; connect weather to daily experiences',
 ARRAY['What is the weather today?','What do you wear when it rains?','Do you like snow?'],
 ARRAY[6], ARRAY[1], ARRAY[4], 3, CURRENT_DATE - INTERVAL '7 days'),

(3, 2, 'Feelings', 'Naming and understanding big feelings through stories and creative expression.',
 '#FF9800', 'Identify basic emotions; practice expressing feelings with words',
 ARRAY['How are you feeling today?','What makes you happy?','What do you do when you feel sad?','Is it okay to feel angry?'],
 ARRAY[2,7], ARRAY[4], ARRAY[2], 5, CURRENT_DATE - INTERVAL '14 days'),

(4, 2, 'Colors', 'Exploring colors through art, stories, and songs. Mixing, matching, and discovering!',
 '#9C27B0', 'Identify primary and secondary colors; explore color mixing',
 ARRAY['What is your favorite color?','What color is the sky?','What happens when you mix red and blue?'],
 ARRAY[4], ARRAY[2], ARRAY[6], 4, CURRENT_DATE - INTERVAL '28 days'),

(5, 3, 'Community Helpers', 'Firefighters, mail carriers, librarians, and more -- the people who help our town.',
 '#F44336', 'Identify community helpers and their roles; appreciate helpers in our town',
 ARRAY['Who helps when there is a fire?','What does a librarian do?','Have you been to the post office?','Who helps you when you are sick?'],
 ARRAY[1,7], ARRAY[6], ARRAY[5], 3, CURRENT_DATE - INTERVAL '56 days'),

(6, 3, 'Under the Sea', 'Fish, whales, octopuses, and coral reefs -- dive into ocean adventures!',
 '#00BCD4', 'Learn about ocean animals; explore the concept of underwater habitats',
 ARRAY['Have you ever been to the ocean?','What animals live under the sea?','How many arms does an octopus have?'],
 ARRAY[5,8], ARRAY[3], ARRAY[3], 2, CURRENT_DATE - INTERVAL '28 days');

-- =============================================================================
-- STORYTIME SESSIONS (12 rows)
-- =============================================================================
-- Mix of completed (past) and scheduled (future) relative to CURRENT_DATE

INSERT INTO storytime_sessions (id, series_id, session_date, start_time, end_time, status, theme_id, book_ids, assigned_leader_id, expected_attendance, actual_attendance) VALUES
-- Baby Bounce: completed sessions
(1, 1, CURRENT_DATE - INTERVAL '21 days',
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '10:00',
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '10:25',
 'completed', 1, ARRAY[1,6], 9, 12, 14),

(2, 1, CURRENT_DATE - INTERVAL '14 days',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '10:00',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '10:25',
 'completed', 2, ARRAY[2,13], 9, 12, 10),

(3, 1, CURRENT_DATE - INTERVAL '7 days',
 (CURRENT_DATE - INTERVAL '7 days')::date + TIME '10:00',
 (CURRENT_DATE - INTERVAL '7 days')::date + TIME '10:25',
 'completed', 1, ARRAY[1,3,6], 9, 14, 16),

-- Baby Bounce: upcoming
(4, 1, CURRENT_DATE + INTERVAL '7 days',
 (CURRENT_DATE + INTERVAL '7 days')::date + TIME '10:00',
 (CURRENT_DATE + INTERVAL '7 days')::date + TIME '10:25',
 'scheduled', 2, ARRAY[2,8], 9, 14, 0),

-- Preschool Storytime: completed sessions
(5, 2, CURRENT_DATE - INTERVAL '22 days',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '10:30',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '11:05',
 'completed', 3, ARRAY[4,8], 9, 18, 20),

(6, 2, CURRENT_DATE - INTERVAL '15 days',
 (CURRENT_DATE - INTERVAL '15 days')::date + TIME '10:30',
 (CURRENT_DATE - INTERVAL '15 days')::date + TIME '11:05',
 'completed', 4, ARRAY[5,9,13], 9, 18, 15),

(7, 2, CURRENT_DATE - INTERVAL '8 days',
 (CURRENT_DATE - INTERVAL '8 days')::date + TIME '10:30',
 (CURRENT_DATE - INTERVAL '8 days')::date + TIME '11:05',
 'completed', 3, ARRAY[4,10], 9, 18, 22),

-- Preschool Storytime: cancelled + upcoming
(8, 2, CURRENT_DATE - INTERVAL '1 day',
 (CURRENT_DATE - INTERVAL '1 day')::date + TIME '10:30',
 (CURRENT_DATE - INTERVAL '1 day')::date + TIME '11:05',
 'cancelled_weather', 3, ARRAY[8,10], 9, 18, 0),

(9, 2, CURRENT_DATE + INTERVAL '6 days',
 (CURRENT_DATE + INTERVAL '6 days')::date + TIME '10:30',
 (CURRENT_DATE + INTERVAL '6 days')::date + TIME '11:05',
 'scheduled', 4, ARRAY[5,9,13], 9, 20, 0),

-- Family Storytime: completed sessions
(10, 3, CURRENT_DATE - INTERVAL '18 days',
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '10:00',
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '10:30',
 'completed', 5, ARRAY[14,15], 9, 22, 25),

(11, 3, CURRENT_DATE - INTERVAL '11 days',
 (CURRENT_DATE - INTERVAL '11 days')::date + TIME '10:00',
 (CURRENT_DATE - INTERVAL '11 days')::date + TIME '10:30',
 'completed', 6, ARRAY[11,12], 9, 22, 19),

-- Family Storytime: upcoming
(12, 3, CURRENT_DATE + INTERVAL '4 days',
 (CURRENT_DATE + INTERVAL '4 days')::date + TIME '10:00',
 (CURRENT_DATE + INTERVAL '4 days')::date + TIME '10:30',
 'scheduled', 5, ARRAY[14,15,10], 9, 22, 0);

-- =============================================================================
-- STORYTIME ATTENDANCE (30 rows)
-- =============================================================================
-- Sessions 1-3 (Baby Bounce completed), 5-7 (Preschool completed), 10-11 (Family completed)
-- Mix of registered patrons (user_id) and walk-ins (child_name/caregiver_name)

INSERT INTO storytime_attendance (id, session_id, user_id, child_name, caregiver_name, age_group, attendee_type, is_first_time, caregiver_email, checked_in_at) VALUES
-- Session 1: Baby Bounce - Animals (14 attendees, showing 5 records)
(1,  1, 204, NULL, NULL, 'babies', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '09:55'),
(2,  1, NULL, 'Oliver', 'Sarah Chen', 'toddlers', 'child', false, 'sarah.chen@email.com',
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '09:58'),
(3,  1, NULL, 'Sarah Chen', NULL, 'families', 'caregiver', false, 'sarah.chen@email.com',
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '09:58'),
(4,  1, NULL, 'Lily', 'Grandma Rose', 'babies', 'child', true, NULL,
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '10:02'),
(5,  1, NULL, 'Grandma Rose', NULL, 'families', 'caregiver', true, NULL,
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '10:02'),

-- Session 2: Baby Bounce - Weather (10 attendees, showing 4 records)
(6,  2, 204, NULL, NULL, 'babies', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '09:57'),
(7,  2, NULL, 'Oliver', 'Sarah Chen', 'toddlers', 'child', false, 'sarah.chen@email.com',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '10:01'),
(8,  2, NULL, 'Emma', 'Dave Kowalski', 'twos', 'child', true, 'dave.k@email.com',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '10:05'),
(9,  2, NULL, 'Dave Kowalski', NULL, 'families', 'caregiver', true, 'dave.k@email.com',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '10:05'),

-- Session 3: Baby Bounce - Animals again (16 attendees, showing 4 records)
(10, 3, 204, NULL, NULL, 'babies', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '7 days')::date + TIME '09:52'),
(11, 3, NULL, 'Oliver', 'Sarah Chen', 'toddlers', 'child', false, 'sarah.chen@email.com',
 (CURRENT_DATE - INTERVAL '7 days')::date + TIME '09:56'),
(12, 3, NULL, 'Emma', 'Dave Kowalski', 'twos', 'child', false, 'dave.k@email.com',
 (CURRENT_DATE - INTERVAL '7 days')::date + TIME '09:59'),
(13, 3, NULL, 'Noor', 'Fatima Al-Rashidi', 'babies', 'child', true, 'fatima.ar@email.com',
 (CURRENT_DATE - INTERVAL '7 days')::date + TIME '10:03'),

-- Session 5: Preschool Storytime - Feelings (20 attendees, showing 5 records)
(14, 5, 206, NULL, NULL, 'fours', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '10:25'),
(15, 5, NULL, 'Mason', 'Jen Hartley', 'threes', 'child', false, 'jen.hartley@email.com',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '10:28'),
(16, 5, NULL, 'Jen Hartley', NULL, 'families', 'caregiver', false, 'jen.hartley@email.com',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '10:28'),
(17, 5, NULL, 'Aiden', 'Marcus Webb', 'fours', 'child', true, NULL,
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '10:30'),
(18, 5, NULL, 'Sophia', 'Lisa Park', 'fives_and_up', 'child', false, 'lisa.park@email.com',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '10:27'),

-- Session 6: Preschool Storytime - Colors (15 attendees, showing 4 records)
(19, 6, 206, NULL, NULL, 'fours', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '15 days')::date + TIME '10:26'),
(20, 6, NULL, 'Mason', 'Jen Hartley', 'threes', 'child', false, 'jen.hartley@email.com',
 (CURRENT_DATE - INTERVAL '15 days')::date + TIME '10:29'),
(21, 6, NULL, 'Chloe', 'Tammy Norris', 'fours', 'child', true, 'tammy.n@email.com',
 (CURRENT_DATE - INTERVAL '15 days')::date + TIME '10:32'),
(22, 6, NULL, 'Tammy Norris', NULL, 'families', 'caregiver', true, 'tammy.n@email.com',
 (CURRENT_DATE - INTERVAL '15 days')::date + TIME '10:32'),

-- Session 7: Preschool Storytime - Feelings again (22 attendees, showing 4 records)
(23, 7, 206, NULL, NULL, 'fours', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '8 days')::date + TIME '10:24'),
(24, 7, NULL, 'Sophia', 'Lisa Park', 'fives_and_up', 'child', false, 'lisa.park@email.com',
 (CURRENT_DATE - INTERVAL '8 days')::date + TIME '10:28'),
(25, 7, NULL, 'Jayden', 'Keisha Williams', 'threes', 'child', false, 'keisha.w@email.com',
 (CURRENT_DATE - INTERVAL '8 days')::date + TIME '10:31'),
(26, 7, NULL, 'Keisha Williams', NULL, 'families', 'caregiver', false, 'keisha.w@email.com',
 (CURRENT_DATE - INTERVAL '8 days')::date + TIME '10:31'),

-- Session 10: Family Storytime - Community Helpers (25 attendees, showing 4 records)
(27, 10, 205, NULL, NULL, 'fives_and_up', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '09:55'),
(28, 10, 207, NULL, NULL, 'threes', 'child', false, NULL,
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '09:58'),
(29, 10, NULL, 'Elijah', 'Tom Brennan', 'fours', 'child', true, 'tbrennan@email.com',
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '10:01'),
(30, 10, NULL, 'Tom Brennan', NULL, 'families', 'caregiver', true, 'tbrennan@email.com',
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '10:01');

COMMIT;
