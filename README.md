# Catan Tracker

An offline companion for Catan game nights. Enter a roll once to see who collects which resources, how often each number has come up, and how your game compares with the odds for two dice.

Open [index.html](index.html) on GitHub, click **Download raw file**, then open the downloaded file in your browser. The entire tracker runs in that one file. You can start logging rolls right away, even without setting up players.

![A four-player game after 44 rolls. The latest 8 pays Maya two Wheat, Sam one Sheep and Liv one Wheat.](docs/dashboard.png)

## At the table

1. **Set up players.** In **New game**, type names separated by commas. You can also use **Add player** to enter a name and choose a colour. Tap **×** to remove someone.
2. **Add buildings.** Pick a settlement or city, then enter up to three adjacent numbers and their resources. When a settlement becomes a city, open that building and select **City 2×** before the next roll.
3. **Log the dice total.** Tap a number or use the keyboard. The bars show your rolls and the gold shading shows the expected distribution. Tap a bar for details, or switch to the curve view.
4. **Move the robber.** Select the number and resource, then check which buildings touch that tile. Choose **Desert** to leave production unblocked.
5. **Keep score.** Live victory points appear below the roll totals as soon as you add players. On a player’s card, use **+** and **−** for extra VP. Tap **Road** or **Army** to award 2 VP, tap another player’s matching button to transfer the award, or tap the holder’s button again to clear it.
6. **Finish the game.** Tap the gold **Scorecard** button or any VP total. Choose the winner, then tap **Finish game** to save the result in **Sessions**. Use **Save & play** to keep playing.

## Scorecard

Settlements count for 1 VP and cities for 2 VP. The dashboard updates automatically when you upgrade. **Extra VP** covers victory point cards or other points. The **−** button can only remove extra VP. If you only tracked rolls, you can enter each player's full score here, leaving out any awards you assign separately.

- Tap a player under **Longest Road** or **Largest Army** to give them 2 VP. Tap someone else to transfer the points, or **Unclaimed** to take them off the board.
- **Edit counts** lets you correct building counts or record road lengths and knights played. Changing a road or knight count recalculates that award. If the lead is tied, choose the holder or leave the award unclaimed.
- Under **Winner**, confirm the suggested player, pick someone else or select **None**. You can revisit a finished game in **Sessions** to edit the scores or resume play.

![A four-player scorecard with both awards assigned and a winner selected.](docs/scorecard.png)

## What happens when the board changes?

Each roll uses the buildings and robber position in play at the time. If a settlement on 8 Wheat pays once, upgrades to a city, then pays again, the total is **3 Wheat**. Editing an old roll in **Recent rolls → View all** uses that roll's original board.

Tap **Resources** to compare players across the whole game, the last 10 rolls or the latest roll. Totals measure production. Trades, spending, theft, discards and bank shortages stay at the table.

## Keyboard shortcuts

| Action | Keys |
| --- | --- |
| Log a roll | Type the total from 2 to 12 |
| Log 10, 11 or 12 in one press | <kbd>0</kbd>, <kbd>-</kbd>, <kbd>=</kbd> |
| Undo the latest roll | <kbd>Backspace</kbd> or <kbd>&#96;</kbd> |
| Choose Wood, Brick, Sheep, Wheat or Ore | <kbd>A</kbd>, <kbd>S</kbd>, <kbd>D</kbd>, <kbd>F</kbd>, <kbd>G</kbd> |
| Save a building | <kbd>Enter</kbd> |

In **Add building**, type `6810adf` and press <kbd>Enter</kbd> to record 6 Wood, 8 Sheep and 10 Wheat.

## Keep your games

Games autosave in the browser where you opened the file. Use **Save game** to give a session a name. Before moving the file, switching browsers or clearing site data, choose **Sessions → Back up all games**. Restore the JSON file with **Import backup**. If you see **Unsaved**, download a backup before closing the tab.

**Export CSV** saves the current game's rolls and production for a spreadsheet.

## Run the tests

Only the test suite needs Node.js and Playwright. From the repository root, run

```sh
npm ci
npx playwright install chromium
npm test
```

The tests open the local HTML file in isolated Chromium sessions and cover keyboard and touch input, dice odds, player setup, production history, live dashboard scores, award transfers and backup recovery.
