'use strict';

module.exports = {
  async up(queryInterface) {
    if (queryInterface.sequelize.getDialect() !== 'postgres') return;

    await queryInterface.sequelize.query(`
      ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;
      ALTER TABLE profiles ADD CONSTRAINT profiles_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

      ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_student_id_fkey;
      ALTER TABLE appointments ADD CONSTRAINT appointments_student_id_fkey
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_subject_area_id_fkey;
      ALTER TABLE appointments ADD CONSTRAINT appointments_subject_area_id_fkey
        FOREIGN KEY (subject_area_id) REFERENCES subject_areas(id);

      ALTER TABLE research_blocks DROP CONSTRAINT IF EXISTS research_blocks_teacher_id_fkey;
      ALTER TABLE research_blocks ADD CONSTRAINT research_blocks_teacher_id_fkey
        FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE;

      ALTER TABLE materials DROP CONSTRAINT IF EXISTS materials_subject_area_id_fkey;
      ALTER TABLE materials ADD CONSTRAINT materials_subject_area_id_fkey
        FOREIGN KEY (subject_area_id) REFERENCES subject_areas(id);
      ALTER TABLE materials DROP CONSTRAINT IF EXISTS materials_target_student_id_fkey;
      ALTER TABLE materials ADD CONSTRAINT materials_target_student_id_fkey
        FOREIGN KEY (target_student_id) REFERENCES users(id) ON DELETE SET NULL;

      ALTER TABLE submissions DROP CONSTRAINT IF EXISTS submissions_student_id_fkey;
      ALTER TABLE submissions ADD CONSTRAINT submissions_student_id_fkey
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE submissions DROP CONSTRAINT IF EXISTS submissions_teacher_id_fkey;
      ALTER TABLE submissions ADD CONSTRAINT submissions_teacher_id_fkey
        FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL;

      ALTER TABLE guardian_students DROP CONSTRAINT IF EXISTS guardian_students_guardian_id_fkey;
      ALTER TABLE guardian_students ADD CONSTRAINT guardian_students_guardian_id_fkey
        FOREIGN KEY (guardian_id) REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE guardian_students DROP CONSTRAINT IF EXISTS guardian_students_student_id_fkey;
      ALTER TABLE guardian_students ADD CONSTRAINT guardian_students_student_id_fkey
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE;

      CREATE INDEX IF NOT EXISTS materials_subject_area_id_idx ON materials(subject_area_id);
      CREATE INDEX IF NOT EXISTS materials_target_student_id_idx ON materials(target_student_id);
      CREATE INDEX IF NOT EXISTS appointments_student_id_idx ON appointments(student_id);
      CREATE INDEX IF NOT EXISTS appointments_start_time_idx ON appointments(start_time);
      CREATE INDEX IF NOT EXISTS submissions_student_id_idx ON submissions(student_id);
      CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);
    `);
  },

  async down(queryInterface) {
    if (queryInterface.sequelize.getDialect() !== 'postgres') return;

    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS materials_subject_area_id_idx;
      DROP INDEX IF EXISTS materials_target_student_id_idx;
      DROP INDEX IF EXISTS appointments_student_id_idx;
      DROP INDEX IF EXISTS appointments_start_time_idx;
      DROP INDEX IF EXISTS submissions_student_id_idx;
      DROP INDEX IF EXISTS sessions_expires_at_idx;

      ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_subject_area_id_fkey;
      ALTER TABLE appointments ADD CONSTRAINT appointments_subject_area_id_fkey
        FOREIGN KEY (subject_area_id) REFERENCES subject_areas(id) ON DELETE CASCADE;
      ALTER TABLE materials DROP CONSTRAINT IF EXISTS materials_subject_area_id_fkey;
      ALTER TABLE materials ADD CONSTRAINT materials_subject_area_id_fkey
        FOREIGN KEY (subject_area_id) REFERENCES subject_areas(id) ON DELETE CASCADE;
    `);
  },
};
