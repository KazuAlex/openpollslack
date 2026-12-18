// Scheduled polls for Open Poll Slack.
//
// Posts polls on a cron schedule, using the same poll layout as the /poll
// command, so voting, closing and deleting work exactly as for a normal poll.
// Polls are defined under "scheduled_polls" in config/default.json.

const cron = require('node-cron');

const WEEKDAY_OFFSETS = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };
const DAY_MS = 24 * 60 * 60 * 1000;

// Today's calendar date in `timeZone`, returned as a Date at UTC midnight.
function todayIn(timeZone) {
  const parts = {};
  for (const p of new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())) {
    parts[p.type] = p.value;
  }
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
}

// Builds the poll options. Either a fixed "options" list, or one option per
// day in "days" for the current week (Monday to Sunday), using "option_format"
// with {weekday} and {date} placeholders, e.g. "{weekday} {date}" -> "Monday 21 Dec".
function buildOptions(poll) {
  if (Array.isArray(poll.options) && poll.options.length > 0) {
    return [...poll.options];
  }

  const timeZone = poll.timezone || 'UTC';
  const locale = poll.locale || 'en-GB';
  const format = poll.option_format || '{weekday} {date}';
  const today = todayIn(timeZone);
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS);

  const weekdayFmt = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long' });
  const dateFmt = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' });

  return (poll.days || ['mon', 'tue', 'wed', 'thu', 'fri']).map((day) => {
    const offset = WEEKDAY_OFFSETS[String(day).toLowerCase().slice(0, 3)];
    if (offset === undefined) {
      throw new Error(`Unknown day "${day}" (use mon, tue, wed, thu, fri, sat, sun)`);
    }
    const d = new Date(monday.getTime() + offset * DAY_MS);
    return format
      .replace(/\{weekday\}/g, weekdayFmt.format(d))
      .replace(/\{date\}/g, dateFmt.format(d));
  });
}

async function getBotToken(orgCol, teamId) {
  const docs = await orgCol.find(teamId ? { 'team.id': teamId } : {}).limit(2).toArray();
  if (docs.length === 0) {
    throw new Error(teamId ? `No installation found for team ${teamId}` : 'No installation found');
  }
  if (!teamId && docs.length > 1) {
    throw new Error('Several workspaces have installed the app: set "team_id" on the scheduled poll');
  }
  if (!docs[0].bot || !docs[0].bot.token) {
    throw new Error('The installation has no bot token');
  }
  return docs[0].bot.token;
}

async function postScheduledPoll(poll, { app, orgCol, createPollView, createCmdFromInfos }) {
  const question = poll.question;
  const options = buildOptions(poll);
  const isAnonymous = !!poll.anonymous;
  const isHidden = !!poll.hidden;
  const isLimited = poll.limit !== undefined && poll.limit !== null;
  const limit = isLimited ? Number(poll.limit) : null;
  // The owner is the only user who can close, delete or reveal the poll.
  const ownerId = poll.owner_user_id || null;

  const cmd = createCmdFromInfos(question, options, isAnonymous, isLimited, limit, isHidden);
  const blocks = createPollView(question, options, isAnonymous, isLimited, limit, isHidden, ownerId, cmd);
  if (!blocks) {
    throw new Error('Poll needs a question and at least one option');
  }

  const token = await getBotToken(orgCol, poll.team_id);
  await app.client.chat.postMessage({
    token,
    channel: poll.channel,
    blocks,
    text: `Poll : ${question}`,
  });
}

function startScheduledPolls(deps) {
  const { config } = deps;
  if (!config.has('scheduled_polls')) {
    return;
  }

  // config objects are immutable; work on a plain copy.
  const polls = JSON.parse(JSON.stringify(config.get('scheduled_polls')));
  const runNow = (process.env.SCHEDULED_POLLS_RUN_NOW || '').split(',').filter(Boolean);

  for (const poll of polls) {
    const name = poll.name || poll.question;

    if (!poll.cron || !cron.validate(poll.cron)) {
      console.error(`[scheduled-polls] "${name}": invalid or missing cron "${poll.cron}", skipped`);
      continue;
    }
    if (!poll.channel || !poll.question) {
      console.error(`[scheduled-polls] "${name}": "channel" and "question" are required, skipped`);
      continue;
    }
    if (!poll.owner_user_id) {
      console.warn(`[scheduled-polls] "${name}": no "owner_user_id", so nobody can close or delete these polls`);
    }

    const run = async () => {
      try {
        await postScheduledPoll(poll, deps);
        console.log(`[scheduled-polls] "${name}" posted to ${poll.channel}`);
      } catch (e) {
        console.error(`[scheduled-polls] "${name}" failed:`, e && e.data ? e.data : e);
      }
    };

    cron.schedule(poll.cron, run, { timezone: poll.timezone || 'UTC' });
    console.log(`[scheduled-polls] "${name}" scheduled: ${poll.cron} (${poll.timezone || 'UTC'})`);

    if (runNow.includes('all') || runNow.includes(name)) {
      run();
    }
  }
}

module.exports = { startScheduledPolls, buildOptions };
