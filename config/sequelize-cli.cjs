require('dotenv').config();

const common = {
  logging: false,
};

if (process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  const sslMode = url.searchParams.get('sslmode');
  url.searchParams.delete('sslmode');
  const sslOptions = sslMode && sslMode !== 'disable'
    ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: true } } }
    : {};
  module.exports = {
    development: {
      ...common,
      url: url.toString(),
      dialect: 'postgres',
      ...sslOptions,
    },
    test: {
      ...common,
      url: url.toString(),
      dialect: 'postgres',
      ...sslOptions,
    },
    production: {
      ...common,
      url: url.toString(),
      dialect: 'postgres',
      ...sslOptions,
    },
  };
} else {
  module.exports = {
    development: { ...common, dialect: 'sqlite', storage: 'data/saas-teacher.sqlite' },
    test: { ...common, dialect: 'sqlite', storage: ':memory:' },
    production: { ...common, dialect: 'sqlite', storage: 'data/saas-teacher.sqlite' },
  };
}
