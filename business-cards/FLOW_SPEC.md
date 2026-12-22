# "Save business card" flow

Saves the card picture sent by the Business Card Generator into **Business
cards to send** (Marketing Assets library, Marketing site), keeping one card
per person.

```
When an HTTP request is received → Find old cards → Condition "Already there"
  yes → Response "exists"
  no  → Delete each old card → Save card → Response "saved"
```

The trigger and Response are premium.

## 1. Trigger

**When an HTTP request is received.** **Who can trigger the flow**: **Anyone**
(the worker has already checked the passcode). **Method**: POST. Under **Use
sample payload to generate schema**, paste:

```json
{ "empId": "Test-Starter", "fileName": "Test-Starter_Business_Card.png", "image": "abc", "overwrite": false }
```

`empId` is not an employee ID: it holds the starter's name as used in the file
name (`Test-Starter`), with any apostrophe doubled for the search below. The
field keeps its first name so the flow didn't have to change.

## 2. SharePoint – Get files (properties only), renamed `Find old cards`

| Field | Value |
|---|---|
| Site Address | Marketing |
| Library Name | Marketing Assets |
| Limit Entries to Folder | Business cards to send |
| Filter Query | `startswith(FileLeafRef,'@{triggerBody()?['empId']}_')` |
| Top Count | `10` |

## 3. Condition, renamed `Already there`

Left (fx), **is equal to**, right (fx) `true`:

```
and(greater(length(body('Find_old_cards')?['value']),0),not(equals(triggerBody()?['overwrite'],true)))
```

## 4. True branch

**Response**, renamed `Reply exists`: Status Code `200`, Body
`{ "status": "exists" }`.

## 5. False branch

1. **Apply to each**, renamed `Each old card`, over (fx)
   `body('Find_old_cards')?['value']`. Inside it, SharePoint **Delete file**:
   Site Address Marketing, File Identifier (fx)
   `items('Each_old_card')?['{Identifier}']`.
2. SharePoint **Create file**, renamed `Save card`: Site Address Marketing,
   Folder Path the `Business cards to send` folder, File Name (fx)
   `triggerBody()?['fileName']`, File Content (fx)
   `base64ToBinary(triggerBody()?['image'])`.
3. **Response**, renamed `Reply saved`: Status Code `200`, Body
   `{ "status": "saved" }`.

Save, then copy the trigger's **HTTP POST URL** into the worker's secret
(`worker/DEPLOY.md`). Never put that URL in this repo.

## The onboarding flow

It works out the file name in a Compose, `Compose_CardFile` (fx):

```
concat(replace(replace(replace(trim(concat(outputs('Compose_StarterName'),' ',outputs('Create_tracker_item')?['body/LastName'])),'.',''),'  ',' '),' ','-'),'_Business_Card.png')
```

Its `Find card` step then looks for that file with the Filter Query
`FileLeafRef eq '@{replace(outputs('Compose_CardFile'),'''','''''')}' and Modified ge '@{outputs('Create_tracker_item')?['body/Created']}'`.
The date check stops it posting an older card left by someone with the same
name.
