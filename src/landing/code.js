// What BDX wrote for the job on this page: the files of the web bot in the documentation, with the notes above their lines.
export const SIGN_IN = `def run(bot: Bot) -> None:
    # Opened /
    bot.web.open(bot.value("PORTAL_URL"))

    # Typed into "User name"
    bot.web.fill("user_name",
        bot.value("STEP1_USER_NAME"))

    # Typed into "Password"
    bot.web.fill("password",
        bot.value("STEP1_PASSWORD"))

    # Clicked "Sign in"
    bot.web.click("sign_in")`;

export const FIND = `def run(bot: Bot) -> None:
    # Typed into "Order number"
    bot.web.fill("order_number",
        bot.value("STEP2_ORDER_NUMBER"))

    # Clicked "Search"
    bot.web.click("search")

    # Clicked "Open" in "Action", the row
    # where "Order #" is the value
    bot.web.click("action", row=bot.value(
        "STEP2_ORDER_OF_THE_ROW_IN_TABLE_ORDERS"))`;

export const APPROVE = `def run(bot: Bot) -> None:
    # Read "Ready to ship"
    bot.web.read("status")

    # Clicked "Approve"
    bot.web.click("approve")

    # Waited for "Approved" to show
    bot.web.wait_until_shows("approved",
        seconds=30)`;
