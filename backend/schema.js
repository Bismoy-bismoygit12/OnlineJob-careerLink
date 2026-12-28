// Created on start when missing. Deleting a user removes everything that belongs to it.
// Works on MySQL 5.7 and later and on MariaDB, the two servers WAMP comes with.
const table = (name, columns) =>
  `CREATE TABLE IF NOT EXISTS ${name} (${columns}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

module.exports = [
  table(
    "users",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    role ENUM('student', 'company', 'admin') NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    is_approved TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL`
  ),
  // Sign ups waiting for the code from their email, see controllers/signupController.js
  table(
    "signups",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL,
    password VARCHAR(100) NOT NULL,
    role ENUM('student', 'company') NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    code_hash CHAR(64) NOT NULL,
    code_sent_at DATETIME(3) NOT NULL,
    emails_sent INT UNSIGNED NOT NULL DEFAULT 1,
    wrong_codes INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    KEY signup_email (email)`
  ),
  // Goes up when a password changes or someone logs out their other devices. Logins made before that stop working.
  table(
    "user_sessions",
    `user_id INT UNSIGNED PRIMARY KEY,
    version INT UNSIGNED NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
  ),
  // The newest "forgot password" code of an account, see controllers/passwordController.js
  table(
    "password_resets",
    `user_id INT UNSIGNED PRIMARY KEY,
    code_hash CHAR(64) NOT NULL,
    sent_at DATETIME(3) NOT NULL,
    wrong_codes INT UNSIGNED NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
  ),
  // The authenticator app secret. "enabled" turns on once a first code was accepted.
  table(
    "admin_authenticators",
    `user_id INT UNSIGNED PRIMARY KEY,
    secret VARCHAR(64) NOT NULL,
    enabled TINYINT(1) NOT NULL DEFAULT 0,
    last_step BIGINT UNSIGNED NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
  ),
  table(
    "attempts",
    `name VARCHAR(191) PRIMARY KEY,
    hits INT UNSIGNED NOT NULL,
    reset_at DATETIME(3) NOT NULL`
  ),
  // `secrets` is encrypted, see utils/secretBox.js
  table(
    "email_providers",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(30) NOT NULL,
    name VARCHAR(255) NOT NULL,
    from_name VARCHAR(255) NOT NULL,
    from_email VARCHAR(255) NOT NULL,
    settings TEXT NOT NULL,
    secrets TEXT NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 0,
    last_used_at DATETIME NULL,
    last_error VARCHAR(500) NOT NULL DEFAULT ''`
  ),
  // One row. `secrets` is encrypted, see utils/secretBox.js
  table(
    "ai_settings",
    `id TINYINT UNSIGNED PRIMARY KEY,
    model VARCHAR(100) NOT NULL,
    secrets TEXT NOT NULL,
    last_used_at DATETIME NULL,
    last_error VARCHAR(500) NOT NULL DEFAULT ''`
  ),
  // One row: the LiveKit server for video calls. `secrets` is encrypted, see utils/secretBox.js
  table(
    "video_settings",
    `id TINYINT UNSIGNED PRIMARY KEY,
    server_url VARCHAR(255) NOT NULL,
    secrets TEXT NOT NULL,
    last_checked_at DATETIME NULL,
    last_error VARCHAR(500) NOT NULL DEFAULT ''`
  ),
  table(
    "student_profiles",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL DEFAULT '',
    last_name VARCHAR(100) NOT NULL DEFAULT '',
    phone VARCHAR(50) NOT NULL DEFAULT '',
    address VARCHAR(255) NOT NULL DEFAULT '',
    profile_image VARCHAR(255) NOT NULL DEFAULT '',
    resume_uploaded VARCHAR(255) NOT NULL DEFAULT '',
    resume_generated MEDIUMTEXT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
  ),
  table(
    "student_education",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    institute VARCHAR(255) NOT NULL,
    degree VARCHAR(20) NOT NULL,
    cgpa DECIMAL(4,2) NOT NULL,
    passing_year SMALLINT UNSIGNED NOT NULL,
    FOREIGN KEY (student_id) REFERENCES student_profiles (id) ON DELETE CASCADE`
  ),
  table(
    "student_skills",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    skill VARCHAR(100) NOT NULL,
    years_of_experience DECIMAL(4,1) NOT NULL,
    related_projects TEXT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES student_profiles (id) ON DELETE CASCADE`
  ),
  table(
    "student_experience",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    role VARCHAR(255) NOT NULL,
    position VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    FOREIGN KEY (student_id) REFERENCES student_profiles (id) ON DELETE CASCADE`
  ),
  // The resume text an applicant or the AI wrote, as JSON. See resume/draft.js
  table(
    "student_resumes",
    `student_id INT UNSIGNED PRIMARY KEY,
    draft MEDIUMTEXT NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    FOREIGN KEY (student_id) REFERENCES student_profiles (id) ON DELETE CASCADE`
  ),
  // Certificates, transcripts, NID and so on. Private until listed in application_documents.
  table(
    "student_documents",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_id INT UNSIGNED NOT NULL,
    kind VARCHAR(30) NOT NULL,
    title VARCHAR(100) NOT NULL,
    file VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (student_id) REFERENCES student_profiles (id) ON DELETE CASCADE`
  ),
  table(
    "company_profiles",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL UNIQUE,
    company_name VARCHAR(255) NOT NULL,
    logo VARCHAR(255) NOT NULL DEFAULT '',
    address VARCHAR(255) NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
  ),
  table(
    "jobs",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    salary VARCHAR(100) NOT NULL,
    position VARCHAR(255) NOT NULL,
    job_type VARCHAR(20) NOT NULL,
    experience_required VARCHAR(100) NOT NULL,
    number_of_positions INT UNSIGNED NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (company_id) REFERENCES company_profiles (id) ON DELETE CASCADE`
  ),
  table(
    "job_skills",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    job_id INT UNSIGNED NOT NULL,
    skill VARCHAR(100) NOT NULL,
    UNIQUE KEY job_skill (job_id, skill),
    FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE`
  ),
  table(
    "applications",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    job_id INT UNSIGNED NOT NULL,
    student_id INT UNSIGNED NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
    applied_at DATETIME NOT NULL,
    UNIQUE KEY one_application (job_id, student_id),
    FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES student_profiles (id) ON DELETE CASCADE`
  ),
  // Which documents the applicant shows to the company with this application
  table(
    "application_documents",
    `application_id INT UNSIGNED NOT NULL,
    document_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (application_id, document_id),
    FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES student_documents (id) ON DELETE CASCADE`
  ),
  // At most one per application. `room` is the name of its LiveKit room.
  table(
    "interviews",
    `application_id INT UNSIGNED PRIMARY KEY,
    kind VARCHAR(20) NOT NULL,
    starts_at DATETIME NOT NULL,
    minutes SMALLINT UNSIGNED NOT NULL,
    address VARCHAR(255) NOT NULL,
    note TEXT NOT NULL,
    room CHAR(36) NOT NULL,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE`
  ),
  table(
    "notifications",
    `id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    type VARCHAR(50) NOT NULL,
    message VARCHAR(500) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
  ),
];
