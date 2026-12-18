# Open source poll for slack

Welcome to the open source poll for slack.  
This repository is hosted on [GitLab](https://gitlab.com/KazuAlex/openpollslack). [Github repository](https://github.com/KazuAlex/openpollslack) is only a mirror.  
But feel free to open new issues on both.  

## Important update

If you have an error when submitting poll, please use the "Add to slack" button [on site](https://openpoll.slack.alcor.space/) to re-authorize the bot on your workspace

### Migrate to v3

To upgrade to v3, you need to have a mongo database.  
Setup your `config/default.json` with new database url and database name:
- `mongo_url`: the url to connect to your mongo database
- `mongo_db_name`: your mongo database name

After that, migrate your old database to the mongo with the script:  
At the root directory, run `./scripts/migrate-v3.sh [MONGO_URL] [MONGO_DB_NAME]`  
Replace `[MONGO_URL]` by the same `mongo_url` and `[MONGO_DB_NAME]` with the same `mongo_db_name` set in your `config/default.json`.  
As an example, with the default data from `config/default.json.dist`, the command line to migrate is:
```
./scripts/migrate-v3.sh mongodb://localhost:27017 open_poll
```

## Scheduled polls

A self-hosted instance can post polls on a schedule. They're built the same way as polls from the `/poll` command, so voting, closing and deleting work the same.  
Add a `scheduled_polls` list to your `config/default.json`. This example posts a poll for the week's dev-daily every Monday at 08:00 Amsterdam time:
```
"scheduled_polls": [
  {
    "name": "dev-daily",
    "cron": "0 8 * * 1",
    "timezone": "Europe/Amsterdam",
    "channel": "C0XXXXXXX",
    "owner_user_id": "U0XXXXXXX",
    "question": "Dev-daily options:",
    "days": ["mon", "tue", "wed", "thu", "fri"],
    "option_format": "{weekday} {date}"
  }
]
```
- `name`: label used in logs and in `SCHEDULED_POLLS_RUN_NOW`
- `cron`: when to post, e.g. `0 8 * * 1` for 08:00 every Monday
- `timezone`: time zone for `cron` (default `UTC`)
- `channel`: the channel **ID** (shown at the bottom of the channel details), not its name
- `owner_user_id`: Slack member ID of the poll owner. Only the owner can close, delete or reveal the poll
- `question`: the poll question
- `days`: days of the current week to list as options, `mon` to `sun`
- `option_format`: text of each day option. `{weekday}` becomes e.g. "Monday", `{date}` e.g. "21 Dec"
- `options` (optional): a fixed list of options, used instead of `days`
- `team_id` (optional): required only when several workspaces have installed the app
- `locale` (optional): language for day and month names (default `en-GB`)
- `anonymous`, `hidden`, `limit` (optional): same as the `/poll` flags, e.g. `"anonymous": true`, `"limit": 2`

To post a scheduled poll right away for testing, start the app with `SCHEDULED_POLLS_RUN_NOW=dev-daily node index.js`, or with `SCHEDULED_POLLS_RUN_NOW=all` to post all of them.  
Polls are posted only while the app is running.

## License

The code is under GNU GPL license. So, you are free to modify the code and redistribute it under same license.  
  
Remember the four freedoms of the GPL :  
> * the freedom to use the software for any purpose,
> * the freedom to change the software to suit your needs,
> * the freedom to share the software with your friends and neighbors, and
> * the freedom to share the changes you make.

## Command usages

### Simple poll
```
/poll "What's your favourite color ?" "Red" "Green" "Blue" "Yellow"
```
### Anonymous poll
```
/poll anonymous "What's your favourite color ?" "Red" "Green" "Blue" "Yellow"
```
### Limited choice poll
```
/poll limit 2 "What's your favourite color ?" "Red" "Green" "Blue" "Yellow"
```
### Hidden poll votes
```
/poll hidden "What's your favourite color ?" "Red" "Green" "Blue" "Yellow"
```
### Anonymous limited choice poll
```
/poll anonymous limit 2 "What's your favourite color ?" "Red" "Green" "Blue" "Yellow"
```
  
For both question and choices, feel free to use slack's emoji, `*bold*` `~strike~` `_italics_` and `` `code` ``  

## Self hosted installation

Wiki pages are available to help you with the [app configuration](https://gitlab.com/KazuAlex/openpollslack/-/wikis/Self-hosted-installation-(v2)) and the [web page configuration](https://gitlab.com/KazuAlex/openpollslack/-/wikis/Web-page).

## Known issues

### More than 15 options

If you have more than 15 options, you will probably raise an error. It's a slack limitation (see [issue #24](https://gitlab.com/openpollslack/openpollslack/-/issues/24)).

## Support me

To support or thank me, you can contact me. I would be happy to provide you my PayPal address.
