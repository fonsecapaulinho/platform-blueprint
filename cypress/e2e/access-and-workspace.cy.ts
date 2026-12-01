describe("Access and workspace", () => {
  it("signs in with valid student credentials", () => {
    cy.on("uncaught:exception", error => error.message.includes("NEXT_REDIRECT") ? false : undefined);
    cy.visit("/sign-in");
    cy.get("#student-email").type("aluno@example.com");
    cy.get("#student-password").type("Demo123!");
    cy.get("#student-password").closest("form").contains("button", "Sign in").click();
    cy.location("pathname", { timeout: 15000 }).should("eq", "/dashboard");
    cy.contains("h2", "Submitted work").should("be.visible");
  });

  it("shows an error for invalid credentials", () => {
    cy.visit("/sign-in");
    cy.get("#student-email").type("aluno@example.com");
    cy.get("#student-password").type("wrong-password");
    cy.get("#student-password").closest("form").contains("button", "Sign in").click();
    cy.contains('[role="alert"]', "Email or password is incorrect.").should("be.visible");
    cy.location("pathname").should("eq", "/sign-in");
  });

  it("continues through the account recovery preview", () => {
    cy.visit("/forgot-password");
    cy.get('input[type="email"]').type("alice@example.com");
    cy.contains("button", "Continue").click();
    cy.contains("Request received").should("be.visible");
    cy.contains("a", "Enter recovery code").click();
    cy.get('input[name="code"]').type("928461");
    cy.contains("button", "Continue").click();
    cy.location("pathname").should("eq", "/reset-password");
  });

  for (const role of ["student", "teacher"] as const) {
    it(`opens the ${role} dashboard`, () => {
      cy.visit("/demo-access");
      cy.contains("button", `Continue as a ${role}`).click();
      cy.location("pathname").should("eq", "/dashboard");
      cy.contains("h2", role === "student" ? "Submitted work" : "Review queue").should("be.visible");
    });
  }

  it("filters the teacher's lesson library by search and status", () => {
    cy.visit("/demo-access");
    cy.contains("button", "Continue as a teacher").click();
    cy.location("pathname").should("eq", "/dashboard");
    cy.visit("/library");
    cy.get('input[type="search"]').type("conditionals");
    cy.location("search").should("include", "q=conditionals");
    cy.get('search button[aria-haspopup="listbox"]').click();
    cy.contains('[role="option"]', "Draft").click();
    cy.location("search").should("include", "status=draft");
    cy.contains("Conditionals: first and second").should("be.visible");
  });

  it("opens a lesson and its materials", () => {
    cy.visit("/demo-access");
    cy.contains("button", "Continue as a student").click();
    cy.location("pathname").should("eq", "/dashboard");
    cy.visit("/assignments/assignment-ana-phrasal");
    cy.contains("Phrasal verbs for everyday situations").should("be.visible");
    cy.contains("a", "Grouped phrasal verbs").should("have.attr", "href", "https://example.com/phrasal-verbs");
  });

  it("selects a multiple-choice answer and updates progress", () => {
    cy.visit("/demo-access");
    cy.contains("button", "Continue as a student").click();
    cy.location("pathname").should("eq", "/dashboard");
    cy.visit("/assignments/assignment-ana-phrasal");
    cy.get('#activity-phrasal-mc-p1 input[value="p1-a"]').check();
    cy.get('#activity-phrasal-mc-p1 input[value="p1-a"]').should("be.checked");
    cy.get("progress").should("have.prop", "value", 1);
  });

  it("retains a written response and updates its word count", () => {
    cy.visit("/demo-access");
    cy.contains("button", "Continue as a student").click();
    cy.location("pathname").should("eq", "/dashboard");
    cy.visit("/assignments/assignment-ana-interview");
    cy.get("#activity-interview-writing-text").type("I have experience teaching English.");
    cy.get("#activity-interview-writing-text").should("have.value", "I have experience teaching English.");
    cy.contains("5 / 200 words").should("be.visible");
  });

  it("does not allow a reviewed assignment to be submitted again", () => {
    cy.visit("/demo-access");
    cy.contains("button", "Continue as a student").click();
    cy.location("pathname").should("eq", "/dashboard");
    cy.visit("/assignments/assignment-ana-past");
    cy.contains("You already submitted this lesson.").should("be.visible");
    cy.contains("button", "Submit answers").should("not.exist");
    cy.contains("a", "See your results").should("have.attr", "href", "/results/submission-ana-past");
  });

  it("shows an existing teacher review to the student", () => {
    cy.visit("/demo-access");
    cy.contains("button", "Continue as a student").click();
    cy.location("pathname").should("eq", "/dashboard");
    cy.visit("/results/submission-ana-past");
    cy.contains("From your teacher").should("be.visible");
    cy.contains("Good control of the regular forms.").should("be.visible");
  });

  it("has no detectable accessibility violations on the sign-in page", () => {
    cy.visit("/sign-in");
    cy.injectAxe();
    cy.checkA11y("main");
  });
});
