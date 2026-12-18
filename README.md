# Focus Task Pomodoro: Pixel Theme

Focus Pixel is a pixel-art desktop planner built with Electron and vanilla JavaScript. Plan a day, focus on one task, and keep a record of small daily habits. To-Do List is a pixel-art desktop app built with Electron. It saves your planner on your computer.

## Getting started

1. Install Node.js 22.12 or newer with npm.
2. Extract the project ZIP. Open the `to-do-list` folder. You should see `package.json` beside this README.
3. Open a terminal in that folder. Run `npm ci` to install the dependencies.
4. Run `npm start`. The **To-Do List** window opens on today's **Tasks** tab. The first launch may need internet access to download Electron.

Next time, open a terminal in the same folder and run `npm start`.

## Add your first task

<img width="483" height="501" alt="Ekran görüntüsü 2026-12-18 130047" src="https://github.com/user-attachments/assets/3b239124-cc50-40e0-a552-5ab69b8b359c" />


Try this on a day with an empty task list.

1. Type `Review chapter 3` in **Input your task!**
2. Choose **School**, keep **Repeat** set to **Never**, and click **Add Task**. The task appears under **My Tasks**. The progress counter reads **0 / 1 tasks done**.
3. Add a second task called `Water the plants` and choose **Home**. Check the box beside **Review chapter 3**. The counter now reads **1 / 2 tasks done**.
4. Under **Show**, click **Home**. Only **Water the plants** appears in the list. The counter still reads **1 / 2** because it includes every task on that date. Click **All** to see both tasks again.

The two category rows do different jobs. **Category** sets the category of the task you are about to add. **Show** filters the tasks already in your list.

## Focus on a task

1. Click the 🍅 button beside **Water the plants**. The **Focus** panel displays **Working on: Water the plants** and starts counting down from **25:00** with the default settings.
2. Click **Pause** if you need to step away. Click **Start** to continue. **Reset** takes the timer back to the full focus duration.
3. After a full focus session, the **Today** counter increases by one. The panel switches to **Break** and displays **05:00**. Click **Start** when you want the break to begin.
4. Check the task's box when the work is finished. The checkbox records task completion. The tomato counter records completed focus sessions.

Prefer a darker screen? Click the moon in the upper-right corner. The sun switches back to the light theme.

<img width="481" height="502" alt="Ekran görüntüsü 2026-12-18 130122" src="https://github.com/user-attachments/assets/eac18967-fd3e-48e6-b1ba-6380a04042b5" />


## Schedule a Monday reminder

<img width="488" height="505" alt="Ekran görüntüsü 2026-12-18 130058" src="https://github.com/user-attachments/assets/1013025c-f23a-46c7-a009-110fe43bb658" />


In the screenshot, Friday, December 18 is selected. To schedule recycling for the following Monday, click **21**. For another month, use the arrows to find it and click the Monday you want. The app opens **Tasks** for that date. Enter `Take out recycling`, choose **Home**, set **Repeat** to **Every Monday**, and click **Add Task**.

Open the following Monday in **Calendar** to see the next occurrence. A dot under a date means it has an unfinished task or a scheduled occurrence waiting to appear. Click the date card in the header to return to today.

| What you want to do | Where to click | What happens |
| --- | --- | --- |
| Skip one Monday | **×** on that Monday's task | That occurrence stays skipped. Later Mondays remain scheduled. |
| Move one reminder to Tuesday | 📅 on the task, then choose Tuesday | The task appears on Tuesday. The rest of the series keeps its Monday schedule. |
| End the weekly reminder | **⚙️ → Repeating tasks → ×** beside the reminder | Unfinished occurrences from today onward are removed. Past occurrences and completed tasks are kept. |

## Track a reading habit

<img width="484" height="505" alt="Ekran görüntüsü 2026-12-18 130106" src="https://github.com/user-attachments/assets/6c3a8b77-4818-4345-aa07-0fcba41acba3" />


1. Open **Habits**, type `Read 10 pages` in **New habit...**, and click **Add Habit**.
2. A row of seven day buttons appears. Yesterday is second from the right and today is at the far right. Hover over a button to see its date.
3. If you read on both days, click both buttons. With just those two days checked, the streak reads **🔥 2**. Click today's button again to undo that check-in. Yesterday still counts, so the streak reads **🔥 1**.

Use a **habit** to track a streak such as daily reading. Use a **repeating task** when you want an item such as recycling to appear in the task list on scheduled dates.

## Change the timer or add a category

<img width="478" height="504" alt="Ekran görüntüsü 2026-12-18 130114" src="https://github.com/user-attachments/assets/e892fe51-0c07-435c-93ce-772a8e1962d9" />


- **Try a short session.** With the timer stopped, open **⚙️**. Set **Focus (minutes)** to `10` and **Break (minutes)** to `2`. Press **Tab** after editing each field. Return to **Tasks** and click **Reset**. The focus timer shows **10:00**. Both fields accept 1–120 minutes.
- **Create a category.** Under **Categories**, type `Garden`, choose a color and click **Add**. Return to **Tasks**, enter `Plant basil`, and click **Add Task**. The new task carries the **Garden** badge. Click the badge to cycle through categories.
- **Adjust sounds.** Clear **Click sound** to silence clicks on buttons and checkboxes. The timer plays its own sound when a session ends.

## What gets saved?

Tasks, repeating schedules, habit check-ins, categories, theme, settings and daily focus totals are stored locally. When you reopen the app, it selects today's date and starts with a fresh focus timer. To find a task you planned for another day, select that date in **Calendar**.

## How the code fits together

| File | Responsibility |
| --- | --- |
| `main.js` | Opens the Electron window and loads the planner. |
| `index.html` | Defines the four views and their controls. |
| `style.css` | Defines the themes, layout and completion animation. |
| `planner.js` | Calculates local calendar dates, recurrence matches and habit streaks. |
| `renderer.js` | Loads saved data, handles input, runs the timer and updates the views. |
| `Pixellari.ttf`, `cute.mp3` | Supply the pixel font and click sound. |

For example, a weekly rule stores its weekday as a number (Sunday is 0). The calendar and task list use the same function to decide whether the rule applies.

```js
const mondayReminder = { start: '2026-12-07', repeat: 1, skip: ['2026-12-14'] }

Planner.ruleApplies(mondayReminder, '2026-12-07') // true: the first Monday
Planner.ruleApplies(mondayReminder, '2026-12-14') // false: skipped occurrence
Planner.ruleApplies(mondayReminder, '2026-12-21') // true: the series continues
```
