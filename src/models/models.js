'use strict';

const { User } = require('./User.model');
const { Token } = require('./Token.model');

User.hasMany(Token, {
  foreignKey: { name: 'userId', allowNull: false },
  onDelete: 'CASCADE',
});

Token.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: false },
});

module.exports = {
  models: {
    User,
    Token,
  },
};
