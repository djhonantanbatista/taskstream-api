import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsersProjectsAndExtendTasks1772400000000
  implements MigrationInterface
{
  name = 'CreateUsersProjectsAndExtendTasks1772400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE,
        "email" character varying NOT NULL,
        "name" character varying NOT NULL,
        "password_hash" character varying NOT NULL,
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "projects" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE,
        "name" character varying NOT NULL,
        "description" character varying,
        "owner_id" uuid NOT NULL,
        CONSTRAINT "PK_projects" PRIMARY KEY ("id"),
        CONSTRAINT "FK_projects_owner" FOREIGN KEY ("owner_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(
      `CREATE TYPE "public"."tasks_priority_enum" AS ENUM('low', 'medium', 'high')`,
    );

    await queryRunner.query(
      `ALTER TABLE "tasks" ADD "priority" "public"."tasks_priority_enum" NOT NULL DEFAULT 'medium'`,
    );

    // Temporary owner + project so existing rows (if any) remain valid
    await queryRunner.query(`
      INSERT INTO "users" ("email", "name", "password_hash")
      VALUES (
        'legacy@taskstream.local',
        'Legacy Owner',
        '$2b$10$invalidhashplaceholder000000000000000000000000000000'
      )
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "projects" ("name", "description", "owner_id")
      SELECT 'Legacy Project', 'Auto-created during migration', u.id
      FROM "users" u
      WHERE u.email = 'legacy@taskstream.local'
      AND NOT EXISTS (SELECT 1 FROM "projects" LIMIT 1)
    `);

    await queryRunner.query(`
      ALTER TABLE "tasks"
      ADD "project_id" uuid
    `);

    await queryRunner.query(`
      UPDATE "tasks" t
      SET "project_id" = p.id
      FROM "projects" p
      WHERE t.project_id IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "tasks"
      ALTER COLUMN "project_id" SET NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "tasks"
      ADD CONSTRAINT "FK_tasks_project"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_tasks_project_id" ON "tasks" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_tasks_status" ON "tasks" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_projects_owner_id" ON "projects" ("owner_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_projects_owner_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_tasks_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_tasks_project_id"`);
    await queryRunner.query(
      `ALTER TABLE "tasks" DROP CONSTRAINT "FK_tasks_project"`,
    );
    await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "project_id"`);
    await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "priority"`);
    await queryRunner.query(`DROP TYPE "public"."tasks_priority_enum"`);
    await queryRunner.query(`DROP TABLE "projects"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
