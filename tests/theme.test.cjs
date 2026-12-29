"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_THEME, THEMES, normalizeTheme, pagePolicy, framePolicy } = require("../theme-core.js");
const base = "https://learn.uwaterloo.ca";
const hdsb = "https://hdsb.elearningontario.ca";

test("student tools, quiz lists, completed results and survey lists are eligible", () => {
  for (const path of [
    "/d2l/home", "/d2l/home/123",
    "/d2l/le/content/123/Home", "/d2l/le/content/123/viewContent/456/View",
    "/d2l/lms/dropbox/user/folder_submit_files.d2l",
    "/d2l/lms/dropbox/user/folder_user_view_feedback.d2l",
    "/d2l/lms/quizzing/quizzing.d2l?ou=123",
    "/d2l/lms/quizzing/user/quizzes_list.d2l?ou=123",
    "/d2l/lms/quizzing/user/quiz_submissions.d2l?ou=123",
    "/d2l/lms/quizzing/user/quiz_submissions_attempt.d2l?ou=123",
    "/d2l/lms/survey/surveys.d2l?ou=123",
    "/d2l/lms/survey/user/surveys_list.d2l?ou=123",
    "/d2l/le/userprogress/123/456/Quizzes/Details",
    "/d2l/le/calendar/123", "/d2l/lms/email/frame.d2l?ou=123",
    "/d2l/le/email/123/Compose"
  ]) for (const host of [base, hdsb]) assert.equal(pagePolicy(host + path), "interface", host + path);
});

test("active and ambiguous assessments, survey answering and self-registration stay default", () => {
  for (const path of [
    "/d2l/lms/quizzing/user/quiz_summary.d2l?qi=42",
    "/d2l/lms/quizzing/user/attempt/quiz_start_frame_auto.d2l",
    "/d2l/lms/quizzing/user/attempt/quiz_attempt.d2l",
    "/d2l/le/quizzes/123/456/attempt",
    "/d2l/lms/quizzing/user/unknown.d2l",
    "/d2l/lms/survey/user/survey_attempt.d2l",
    "/d2l/le/surveys/123/456/take",
    "/d2l/lms/legacy/selfregistration.d2l",
    "/d2l/tools/selfregistration/course/index.asp",
    "/d2l/common/dialogs/quickLink/quickLink.d2l?type=quiz"
  ]) for (const host of [base, hdsb]) assert.equal(pagePolicy(host + path), "excluded", host + path);
});

test("other hosts, SSO, and course-authored files are outside the theme", () => {
  for (const url of [
    "https://adfs.uwaterloo.ca/adfs/ls/",
    "https://learn.uwaterloo.ca/content/course/page.html",
    "https://learn.uwaterloo.ca.example.com/d2l/home",
    "http://learn.uwaterloo.ca/d2l/home",
    "https://hdsb.elearningontario.ca.example.com/d2l/home",
    "https://another-school.elearningontario.ca/d2l/home",
    "http://hdsb.elearningontario.ca/d2l/home",
    "about:blank"
  ]) assert.equal(pagePolicy(url), "outside", url);
});

test("defaults to GitHub Dark and migrates retired theme preferences", () => {
  assert.equal(DEFAULT_THEME, "github");
  assert.deepEqual(THEMES, ["github", "oled", "nord", "dracula", "midnight", "site"]);
  for (const mode of THEMES) {
    assert.equal(normalizeTheme(mode), mode);
  }
  for (const mode of ["native", "dark", "system", undefined, null, "unknown"]) {
    assert.equal(normalizeTheme(mode), "github");
  }
});

function top(path, origin = base) {
  const win = { location: { href: origin + path } };
  win.parent = win;
  win.top = win;
  return win;
}

function frame(parent, url, classes) {
  return {
    parent, top: parent.top,
    location: { href: url },
    frameElement: { matches: selector => classes.some(c => selector.includes(c)) },
  };
}

test("nested D2L UI frames are themed, authored frames remain default", () => {
  const shell = top("/d2l/lms/email/frame.d2l");
  assert.equal(framePolicy(frame(shell, base + "/d2l/le/email/123/Compose", [])), "interface");
  assert.equal(framePolicy(frame(shell, "about:blank", ["tox-edit-area__iframe"])), "editor");
  assert.equal(framePolicy(frame(shell, base + "/d2l/file.pdf", ["d2l-fileviewer-rendered-pdf"])), "outside");
  assert.equal(framePolicy(frame(shell, base + "/d2l/le/content/123/viewContent/1/View", ["d2l-iframe-fit-user-content"])), "outside");
});

test("only same-origin embedded HTML course files are eligible for reading mode", () => {
  const shell = top("/d2l/le/content/123/viewContent/1/View");
  const material = frame(shell, base + "/content/enforced/123/notes.html", ["d2l-iframe-fit-user-content"]);
  material.document = { contentType: "text/html", querySelector: () => null };
  assert.equal(framePolicy(material), "material");
  assert.equal(framePolicy(frame(material, base + "/d2l/home", [])), "outside");
  const pdf = frame(shell, base + "/content/enforced/123/notes.pdf", ["d2l-fileviewer-rendered-pdf"]);
  pdf.document = { contentType: "application/pdf" };
  assert.equal(framePolicy(pdf), "outside");
  const external = frame(shell, "https://example.com/notes.html", ["d2l-iframe-fit-user-content"]);
  external.document = { contentType: "text/html" };
  assert.equal(framePolicy(external), "outside");
  assert.equal(pagePolicy(base + "/content/enforced/123/notes.html"), "outside");
});

test("excluded ancestor overrides even normally eligible nested frames", () => {
  const shell = top("/d2l/lms/quizzing/user/attempt/quiz_attempt.d2l");
  const nested = frame(shell, base + "/d2l/le/content/123/Home", []);
  assert.equal(framePolicy(nested), "excluded");
  assert.equal(framePolicy(frame(nested, "about:blank", ["tox-edit-area__iframe"])), "excluded");
});

test("embedded assessment ancestors exclude nested interface and editor frames", () => {
  const shell = top("/d2l/home");
  shell.document = { querySelector: () => ({}) };
  assert.equal(framePolicy(frame(shell, base + "/d2l/le/content/123/Home", [])), "excluded");
  assert.equal(framePolicy(frame(shell, "about:blank", ["tox-edit-area__iframe"])), "excluded");
});


test("HDSB login and authentication paths retain site default", () => {
  for (const host of [base, hdsb]) {
    for (const path of ["/d2l/login?sessionExpired=0", "/d2l/loginh/", "/d2l/logout", "/d2l/lp/authentication/saml"])
      assert.equal(pagePolicy(host + path), "excluded");
  }
});

test("HDSB embedded course files use only their own origin", () => {
  const shell = top("/d2l/le/content/123/Home", hdsb);
  const material = frame(shell, hdsb + "/content/enforced/123/notes.html", ["d2l-iframe-fit-user-content"]);
  material.document = { contentType: "text/html", querySelector: () => null };
  assert.equal(framePolicy(material), "material");
  assert.equal(framePolicy(frame(material, hdsb + "/d2l/home", [])), "outside");
  const foreign = frame(shell, base + "/content/enforced/123/notes.html", ["d2l-iframe-fit-user-content"]);
  foreign.document = material.document;
  assert.equal(framePolicy(foreign), "outside");
  assert.equal(framePolicy(frame(top("/d2l/lms/quizzing/user/quiz_attempt.d2l", hdsb), hdsb + "/d2l/home", [])), "excluded");
});
