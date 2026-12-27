import session from 'express-session';

export default class SequelizeSessionStore extends session.Store {
  constructor(Session) {
    super();
    this.Session = Session;
  }

  get(sid, callback) {
    this.Session.findByPk(sid)
      .then((row) => {
        if (!row || row.expires_at <= new Date()) {
          if (row) row.destroy().catch(() => {});
          return callback(null, null);
        }
        try {
          return callback(null, JSON.parse(row.data));
        } catch (error) {
          return callback(error);
        }
      })
      .catch(callback);
  }

  set(sid, sessionData, callback) {
    const expires = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);
    this.Session.upsert({
      sid,
      data: JSON.stringify(sessionData),
      expires_at: expires,
    }).then(() => callback && callback(null)).catch(callback);
  }

  destroy(sid, callback) {
    this.Session.destroy({ where: { sid } })
      .then(() => callback && callback(null))
      .catch(callback);
  }

  touch(sid, sessionData, callback) {
    const expires = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);
    this.Session.update({ expires_at: expires }, { where: { sid } })
      .then(() => callback && callback(null))
      .catch(callback);
  }
}
