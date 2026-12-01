-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(255) NULL,
    `email` VARCHAR(255) NOT NULL,
    `email_verified` DATETIME(3) NULL,
    `image` VARCHAR(2048) NULL,
    `password_hash` VARCHAR(255) NULL,
    `streak_length` INTEGER NOT NULL DEFAULT 0,
    `streak_best` INTEGER NOT NULL DEFAULT 0,
    `streak_total_cycles` INTEGER NOT NULL DEFAULT 0,
    `streak_completed_days` INTEGER NOT NULL DEFAULT 0,
    `streak_last_day` CHAR(10) NULL,
    `show_done` BOOLEAN NOT NULL DEFAULT true,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `synced_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `accounts` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `type` VARCHAR(255) NOT NULL,
    `provider` VARCHAR(255) NOT NULL,
    `provider_account_id` VARCHAR(255) NOT NULL,
    `refresh_token` TEXT NULL,
    `access_token` TEXT NULL,
    `expires_at` INTEGER NULL,
    `token_type` VARCHAR(255) NULL,
    `scope` VARCHAR(2048) NULL,
    `id_token` TEXT NULL,
    `session_state` VARCHAR(255) NULL,

    INDEX `accounts_user_id_idx`(`user_id`),
    UNIQUE INDEX `accounts_provider_provider_account_id_key`(`provider`, `provider_account_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tasks` (
    `user_id` CHAR(36) NOT NULL,
    `id` CHAR(36) NOT NULL,
    `position` INTEGER NOT NULL,
    `text` VARCHAR(500) NOT NULL,
    `priority` BOOLEAN NOT NULL,
    `type` ENUM('normal', 'periodic', 'interval', 'scheduled') NOT NULL,
    `weekdays` JSON NULL,
    `every` INTEGER NULL,
    `start` CHAR(10) NULL,
    `date` CHAR(10) NULL,
    `time` CHAR(5) NULL,
    `done_on` CHAR(10) NULL,
    `goal_id` CHAR(36) NULL,
    `linked_on` CHAR(10) NULL,

    INDEX `tasks_user_id_idx`(`user_id`),
    PRIMARY KEY (`user_id`, `id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `goals` (
    `user_id` CHAR(36) NOT NULL,
    `id` CHAR(36) NOT NULL,
    `position` INTEGER NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `start` CHAR(10) NOT NULL,
    `end` CHAR(10) NOT NULL,
    `featured` BOOLEAN NOT NULL,
    `completed_on` CHAR(10) NULL,
    `reopened_on` CHAR(10) NULL,
    `closed_on` CHAR(10) NULL,
    `closed_state` ENUM('done', 'missed') NULL,
    `closed_done` INTEGER NULL,
    `closed_total` INTEGER NULL,
    `closed_task_ids` JSON NULL,

    INDEX `goals_user_id_idx`(`user_id`),
    PRIMARY KEY (`user_id`, `id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `task_completions` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `position` INTEGER NOT NULL,
    `task_id` CHAR(36) NOT NULL,
    `goal_id` CHAR(36) NULL,
    `day` CHAR(10) NOT NULL,
    `once` BOOLEAN NOT NULL,

    INDEX `task_completions_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `day_records` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `day` CHAR(10) NOT NULL,
    `count` INTEGER NOT NULL,
    `done` BOOLEAN NOT NULL,

    INDEX `day_records_user_id_idx`(`user_id`),
    UNIQUE INDEX `day_records_user_id_day_key`(`user_id`, `day`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `goals` ADD CONSTRAINT `goals_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `task_completions` ADD CONSTRAINT `task_completions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `day_records` ADD CONSTRAINT `day_records_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
