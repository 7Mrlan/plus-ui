const buildCommit = require("cz-customizable/lib/build-commit");
const readConfigFile = require("cz-customizable/lib/read-config-file");
const questionsLib = require("cz-customizable/lib/questions");

module.exports = {
  prompter(cz, commit) {
    const config = readConfigFile();
    config.subjectLimit = config.subjectLimit || 100;

    const questions = questionsLib.getQuestions(config, cz);

    cz.prompt(questions).then((answers) => {
      let commitStr = buildCommit(answers, config);

      if (typeof config.formatCommit === "function") {
        const parsed = {
          type: answers.type,
          scope: answers.scope,
          subject: answers.subject,
          body: answers.body,
          footer: answers.footer,
          breaking: answers.breaking
        };
        const formatted = config.formatCommit(parsed) || {};

        const rebuildStr = buildCommit(formatted, config);
        commitStr = rebuildStr;
      }

      console.log("\n" + "=".repeat(50));
      console.log("Final commit message:");
      console.log(commitStr);
      console.log("=".repeat(50) + "\n");

      commit(commitStr);
    });
  }
};
