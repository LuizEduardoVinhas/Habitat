require('dotenv').config();

const common = {
  logging: false,
};

if (process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete('sslmode');
  module.exports = {
    development: {
      ...common,
      url: url.toString(),
      dialect: 'postgres',
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: true },
      },
    },
    test: {
      ...common,
      url: url.toString(),
      dialect: 'postgres',
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: true },
      },
    },
    production: {
      ...common,
      url: url.toString(),
      dialect: 'postgres',
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: true },
      },
    },
  };
} else {
  module.exports = {
    development: { ...common, dialect: 'sqlite', storage: 'data/saas-teacher.sqlite' },
    test: { ...common, dialect: 'sqlite', storage: ':memory:' },
    production: { ...common, dialect: 'sqlite', storage: 'data/saas-teacher.sqlite' },
  };
}
