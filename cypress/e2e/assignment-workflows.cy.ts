describe("Assignment workflows", () => {
  beforeEach(() => {
    cy.task("resetMock");
  });

  function signInAs(role: "student" | "teacher") {
    cy.visit("/demo-access");
    cy.contains("button", `Continue as a ${role}`).click();
    cy.location("pathname", { timeout: 15000 }).should("eq", "/dashboard");
  }

  it("preserves a written response after a failed submission", () => {
    signInAs("student");
    cy.visit("/assignments/assignment-ana-interview");
    const answer = Array(80).fill("experience").join(" ");
    cy.get("#activity-interview-writing-text").should("be.enabled").type(answer, { delay: 0 });
    cy.task("failMock", "submissions.saveAttempt");
    cy.contains("button", "Submit answers").click();
    cy.contains("The mock service is unavailable. Try again.").should("be.visible");
    cy.get("#activity-interview-writing-text").should("have.value", answer);
    cy.contains("button", "Submit answers").should("be.enabled");
    cy.contains("button", "Submit answers").click();
    cy.location("pathname", { timeout: 30000 }).should("eq", "/results/submission-assignment-ana-interview");
  });

  it("submits successfully and prevents duplicate submission", () => {
    signInAs("student");
    cy.visit("/assignments/assignment-ana-phrasal");
    cy.get('#activity-phrasal-mc-p1 input[value="p1-a"]').should("be.enabled").check();
    cy.contains("button", "Submit answers").click();
    cy.location("pathname", { timeout: 20000 }).should("eq", "/results/submission-assignment-ana-phrasal");
    cy.visit("/assignments/assignment-ana-phrasal");
    cy.contains("You already submitted this lesson.").should("be.visible");
    cy.contains("button", "Submit answers").should("not.exist");
  });

  it("assigns a lesson and lets the student answer fill-in-the-blank questions", () => {
    signInAs("teacher");
    cy.visit("/library");
    cy.contains("article", "Past simple: regular and irregular verbs")
      .contains("button", "Assign").click();
    cy.get("dialog[open]").should("be.visible").within(() => {
      cy.contains("label", "Diego Alves").find('input[type="checkbox"]').check();
      cy.contains("button", "Assign lesson").click();
      cy.contains("Lesson assigned to 1 student.").should("be.visible");
    });
    cy.setCookie("blueprint-demo-session", JSON.stringify({ userId: "student-diego", role: "student" }));
    cy.visit("/assignments/assignment-student-diego-lesson-past-simple");
    cy.get("#activity-past-simple-gap-g1-gap1").should("be.enabled").type("travelled");
    cy.get("#activity-past-simple-gap-g2-gap2").type("opened");
    cy.get("#activity-past-simple-gap-g2-gap3").type("walked");
    cy.get("progress").should("have.prop", "value", 2);
  });

  it("displays newly saved teacher feedback to the student", () => {
    signInAs("teacher");
    cy.visit("/results/submission-ana-past");
    cy.get("#review-comment").should("be.enabled").clear().type("Excellent work on these activities.")
      .should("have.value", "Excellent work on these activities.");
    cy.contains("button", "Save feedback").click();
    cy.contains("Feedback saved. The student can see it now.").should("be.visible");
    cy.task("getMockFeedback", "submission-ana-past").its("comment").should("eq", "Excellent work on these activities.");
    signInAs("student");
    cy.visit("/results/submission-ana-past");
    cy.contains("Excellent work on these activities.").should("be.visible");
  });
});
