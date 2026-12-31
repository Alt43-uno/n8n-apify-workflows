# Agent skills for Apify

Each folder is a self-contained skill with instructions, a fictional input and Python scripts. Open its SKILL.md to review the workflow. Copy the entire chosen directory into the skill directory supported by your agent. You can preview the example without installing an agent.

| Skill | Preview from the skill folder with Python 3.10+ | Paid result after approval |
| --- | --- | --- |
| [Supplier asset delta](apify-supplier-asset-delta/SKILL.md) | `python -B scripts/supplier.py example.json` | A price report and an archive of selected supplier files |
| [PDF citation audit](apify-pdf-citation-audit/SKILL.md) | `python -B scripts/cite.py example.json` | Markdown with page references and a page coverage check |
| [Video opening review](apify-video-opening-review/SKILL.md) | `python -B scripts/opening.py example.json` | A shot sheet and timing evidence for an opening review |

The commands above are local previews. They never start a paid run. We publish and earn from the linked Apify Actors. Live execution requires permission to share the inputs, a private API token and explicit approval of spending. Check the individual skill for its required arguments and limits. Keep private inputs, signed URLs, credentials and output directories outside public repositories.
