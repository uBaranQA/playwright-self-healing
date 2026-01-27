Feature: Add Item to Cart

  Scenario Outline: User adds an item to the cart successfully
    Given I navigate to the homepage
    When I add the "<itemtype>" item to the cart
    Then I should see the item in the cart
    Examples:
    |itemtype|
    |Pliers  |