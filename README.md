# Focus Task Pomodoro: Pixel Theme

Focus Pixel is a pixel-art desktop planner built with Electron and vanilla JavaScript. Choose a task from your calendar, start a Pomodoro for it, and see how many focus sessions you finish today. Tasks, habit check-ins, and preferences are saved locally on your device.

## Try a study session

1. Open **Calendar** and select a day. In **Tasks**, enter `Review calculus notes`, choose **School**, and click **Add Task**.
2. Click the 🍅 beside the task to focus on it. You can pause the timer if you need to step away.
3. When the session ends, the daily count goes up and the timer switches to **Break**. Click **Start** when you are ready for the break.
4. Check off the task when the work is done. The daily progress bar and the School category bar update together.

## What else can you do?

- **Plan recurring work.** Set a task to repeat every day or on a particular weekday. Drag tasks to reorder them, or filter the list by category.
- **Track habits.** Add a habit such as “Speak English for 10 min.” Check off days in the seven-day view and follow your current streak.
- **Make the planner yours.** Create color-coded categories, switch themes, adjust focus and break lengths, or turn off click sounds.

## Run locally

Install Node.js 22.12 or later with npm. Download or clone the repository and open a terminal in the folder containing `package.json`.

```sh
npm ci
npm start
```

The first command installs the project's dependencies. The second opens the desktop app. On later launches, just run `npm start`.

## Explore the code

| File | What it does |
| --- | --- |
| `main.js` | Creates the Electron window and loads the planner. |
| `index.html` | Defines the Tasks, Calendar, Habits, and Settings tabs. |
| `renderer.js` | Handles task lists, recurring dates, timer sessions, and habit check-ins. Saves progress with `localStorage`. |
| `style.css` | Styles the layout, themes, progress bars, and pixel font. |
