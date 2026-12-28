class User {
  constructor({
    id,
    name = "",
    major = null,
    personal_info = "",
    classes = [],
    account = null,
  }) {
    this.id = id;
    this.name = name;
    this.major = major;
    this.personalInfo = personal_info;
    this.classes = classes;
    this.account = account;
  }
}

class Student extends User {
  constructor({ id, name, major, personal_info, classes, account }) {
    super({ id, name, major, personal_info, classes, account });
    this.role = "STUDENT";
  }
}

class Lecturer extends User {
  constructor({ id, name, major, personal_info, classes, account }) {
    super({ id, name, major, personal_info, classes, account });
    this.role = "TEACHER";
  }
}

module.exports = {
  User,
  Student,
  Lecturer,
};
