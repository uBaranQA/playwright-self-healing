Feature: User Login

  Scenario: Successful login with valid credentials
    Given the user navigates to the login page at "https://brickconnect-front.vercel.app/en/"
    When the user clicks the login button with text "Login"
    And the user enters email "test@example.com" and password "tester123"
    And the user clicks the submit button
    Then the user should be logged in and see their email "test@example.com"