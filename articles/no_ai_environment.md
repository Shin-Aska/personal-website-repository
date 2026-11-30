# The last stand for AI-free software

## Introduction

With LLMs being widely adopted in software development, both in corporate and open-source environments, corporate and hobbyist developers alike are using all sorts of LLM-powered tools to assist them in their development workflow.

Ideally, regardless of whether or not the software has been developed with an LLM, with LLM assistance, or through vibe coding, it should not make a difference to the end user. Unfortunately, there is a group of people that believes otherwise and would prefer that their software not be tainted by AI-generated code in any shape or form.

In this article, we will explore the options available for these AI purists, since, unfortunately, even in open-source projects, the adoption of AI in their development has been growing stronger and stronger and is thus leaving these end users with fewer and fewer options to choose from.

## AI-assisted vs Full AI workflow

As the use of AI in software development grows, the industry has settled on two forms of development with AI right now: the AI-assisted path, where it either uses generated code in a controlled way, like generating a specific class or method, or uses AI autocomplete, AI auto-commit and/or AI code review.

On the other hand, a full AI workflow takes a leap of faith and lets an LLM plus a harness do most of the development for you. This is where the term "vibe coding" started, where people with little to no technical background use AI to generate software just by purely using prompts and self-QA testing. They don't understand the code the AI generates and the risks that come from it.

The other part is those who know the technical details and decided to fully embrace AI and develop AI workflows with it, to the point that they started even trusting the LLM blindly because they think their workflow can actually mitigate the "weaknesses" of an LLM. Whether or not their workflow works is another story, but for me, I think just because an LLM can continuously solve the problem successfully doesn't mitigate the weaknesses inherent to an LLM, and thus we shouldn't blindly trust it, as it can be dangerous.

Admittedly, I am a big proponent of AI-assisted development, though, and do spec-driven development most of the time and manually review the code myself, then do AI-assisted auto testing, freeze the behavior by generating automated tests, and do some manual testing afterwards. It does allow me to work more within a week, which I find very nice. That being said, I want to make a clear line in the sand because we will be discussing software that belongs to either of the two groups.

## AI taint in open-source software

Since I discussed the difference between two software development methodologies, to some, both are the same: AI. The moment AI touches the codebase, they will no longer use this software. This might not be a big deal, but actually, it kinda is, since, as I pointed out before, the adoption of LLMs in development has been widespread.

For a start, I like to call these day-zero projects that obviously have AI in them from the beginning, such as Artcraft suite (you should know this because it made headlines for cloning Adobe using Claude). Then there are projects that previously were human but fully accept a full AI workflow, such as Prometheus, which I know well because I use it at work to monitor running microservices.

Some are less lenient, like LibreOffice, which [only allows AI assistance](https://blog.documentfoundation.org/blog/2026/11/24/updated-and-more-restrictive-policy-for-llm-usage-in-libreoffice-development/) but not a full AI workflow. This basically means that if you contribute, a human will review your code and ask you questions, and you must answer them to the best of your knowledge and not ask an AI to answer on your behalf.

There is also a mix. For example, the Linux kernel accepts fully AI-generated contributions [given that such contributions are under human accountability](https://cdn.kernel.org/doc/html/latest/process/generated-content.html). In my interpretation, I see that it is similar to LibreOffice in a way, since they do require a human to be contacted when the PR is made.

It's an interesting distinction because essentially all of these projects do require human accountability but how they consider it differs:

- **Prometheus:** Human accountability can be established during review.
- **Linux:** Human accountability must be established before submission.
- **LibreOffice:** Human oversight begins before AI is even used.

I will start with the easier path: if you are OK with some AI-assisted or AI-permitted components under human accountability, you still have reasonable options. On the other hand, going fully NO AI is a much more difficult path, but based on my research and testing, it is still doable. However, there will be sacrifices needed for you to accomplish this.

## Experimentation: Trying to reach a No-AI setup

I began by brainstorming how to solve this problem, the problem of an AI purist. It became clear to me that the best way to approach this experiment would be through different levels, depending on how far you are willing to go with your principles.

The first level would be the pragmatist, accepting an AI-permissive kernel but supporting projects with restrictive AI policies.

The second leans more towards a purist, where the OS and its base or first-party components are against AI-generated contributions while leaving third-party applications alone. So, you may still use a port of an application that is known to have AI-tainted code, granted that it is a third-party application.

The third is the extreme one: going as close to zero-AI as possible on a modern system, avoiding AI-tainted software across both the base OS and the applications you actually use. This is where simply choosing software whose developers oppose AI starts to get tricky, because you also have to account for the dependencies that the software relies on.

### Level 1 - Sticking to Linux

Even though the Linux kernel team accepts LLM-generated code, there still needs to be a human who is accountable for the contribution, and human review remains an important part of the development process.

Of course, Linux is just one part of the equation; it is just a kernel, after all.

As for distros, I would avoid Ubuntu for this experiment since they have been replacing traditional core components with alternatives such as Rust Coreutils, which explicitly accepts and already contains AI-assisted contributions.

Chimera Linux is one of my top picks since it has a strong anti-AI policy and is an independent distribution rather than being based on another distro with a permissive AI policy.

- [ ] [![](images/anti_ai_chimera.png)](images/anti_ai_chimera.png)
- [ ] Figure 1. Chimera Linux running KDE Plasma 6

You can also game on it. Flatpak is particularly useful on Chimera Linux given its unconventional userland and use of musl instead of glibc (of course, that means accepting third-party runtimes and apps, which fits the pragmatic Level 1 mindset). So, if Flatpak is your thing, then you will feel right at home with Chimera Linux.

### Level 2 - Leaving Linux

If my option is to leave Linux altogether and stick to an ecosystem where the developers actively oppose AI-generated code in their base system while tolerating it in third-party applications, Haiku is one of my favorite choices.

Haiku is an open-source operating system inspired by BeOS, an operating system that has an interesting history of almost becoming the next OS for Mac computers. Apple eventually chose to acquire NeXT instead, bringing Steve Jobs back to the company, with NeXT's technology becoming the foundation for what would later be known as Mac OS X.

- [ ] [![](images/anti_ai_haiku.png)](images/anti_ai_haiku.png)
- [ ] Figure 2. Haiku OS running modern Firefox and LibreOffice

This is a good base operating system for our experiment because its first-party development explicitly prohibits AI-generated contributions. They even wrote an **AGENTS.md** file to make their AI stance known to the public and instruct AI agents not to generate contributions for their codebase.

Of course, Haiku does not have as extensive a selection of applications as Linux. Since Level 2 leaves third-party applications alone, Firefox and Falkon, for example, are decent browsers for modern web usage. Haiku's default browser, WebPositive, is also good, although I find Falkon to be a more capable option for modern websites. Falkon uses Qt WebEngine, which is based on Chromium, whereas WebPositive uses WebKit.

There is no official Google Chrome port, and the overall variety of applications is considerably smaller than on Linux, but its software center, HaikuDepot, does offer a decent selection of applications.

Although Haiku is still in beta, its hardware support has improved considerably since the last time I tried it. I remember when hardware-accelerated 3D graphics were practically out of the question, but there are now experimental drivers that provide GPU acceleration for selected hardware. Heck, they even ported 0 A.D., which is a relatively modern FOSS RTS game.

### Level 3 - Full No-AI

At first, I thought this was impossible. Then I realized, wait, there is still some room for this.

NetBSD, just like Haiku, has a strict policy regarding AI-generated contributions, perhaps the clearest anti-AI stance in the BSD ecosystem. It restricts AI-generated contributions to its own codebase, but unlike Haiku, NetBSD does not aim to provide an extensive collection of first-party graphical desktop applications.

Instead, its base system is more focused on the traditional components of a Unix operating system, such as the kernel, system utilities, networking stack, etc.

- [ ] [![](images/anti_ai_netbsd_desktop_emacs.png)](images/anti_ai_netbsd_desktop_emacs.png)
- [ ] Figure 3. NetBSD with its bundled window manager, CTWM (Claude's Tab Window Manager). No, this was not made by the Claude LLM from Anthropic.

In my example above, I went with Emacs for everything (web browsing, spreadsheets, text editing, document editing, games, and even a calculator).

GNU is currently very careful with LLM-generated code due to copyright concerns (remember, GPLv3, the latest version of the GNU General Public License, is a strong copyleft license). As a precaution, the Emacs maintainers are not accepting LLM-generated code for now, pending a broader decision from the GNU Project.

This covers contributions to Emacs itself, its bundled Lisp libraries, and its first-party components such as EWW, SES, Calc, etc. For third-party packages, you have to double-check, though, but fortunately, Org mode is also restrictive with AI-generated contributions.

Although you could certainly install LibreOffice and Firefox here, NetBSD has a larger collection of applications compared to Haiku (although not as extensive as Linux). You can even install KDE Plasma or GNOME if you prefer a more traditional modern desktop experience.

You have to understand that I only chose NetBSD because it has the clearest restrictive AI contribution policy among the major BSDs. Depending on your hardware, you may have better compatibility with another BSD, particularly FreeBSD, which has considerably better support for modern graphics hardware.

Unlike Linux distributions, the major BSDs do not share a single actively maintained upstream kernel. They are independent operating systems descended from the Berkeley Software Distribution, or fragments of the good ol' days, if you will. Although they share a base, their kernels and base systems have diverged considerably over the decades.

Naturally, each of them has a separate stance regarding AI-generated contributions:

- **NetBSD** explicitly considers LLM-generated code to be presumptively tainted and prohibits committing it without prior written approval from its core team.
- **OpenBSD** also opposes AI-generated code, with its founder, Theo de Raadt, expressing concerns regarding copyright and licensing, although there does not appear to be a comprehensive written policy covering the entire project.
- **FreeBSD** is currently developing its own AI contribution policy, although its developer survey suggests that it is more likely to adopt conditional acceptance than an outright prohibition.
- **DragonFly BSD** does not appear to have an explicitly documented stance regarding AI-generated contributions at the time of writing.

Mind you, just because these operating systems develop their own kernels does not mean that they are completely independent of third-party software. They still import external code, drivers, libraries, compilers, and utilities.

Furthermore, installing an application through NetBSD's package manager does not mean you are getting a specially curated, AI-free version of that application. You still have to do your homework regarding the software you install. This is precisely why I went with the bundled CTWM and pretty much used Emacs for everything here, as a practical demonstration of how close you can get to a No-AI setup without deliberately resorting to outdated software.

### Level 4 - The secret impossible level

If we really want to dig deep down the rabbit hole, if you haven't noticed in the earlier levels, I said not to use this, not to use that because it has AI-tainted code. Even in Level 3, once you start auditing transitive dependencies (not to mention compilers, X11, or firmware), problems show up. One component that got pulled in alongside my Emacs setup on NetBSD is Python. Although that Python version is not known to have AI-generated code throughout, Python did start to accept AI contributions in that version, which basically means we are shit out of luck. Maybe FreeDOS can give us freedom there? I did check, even though we are running on outdated software, we are able to browse the web using links2 and chat in IRC.

- [ ] [![](images/anti_ai_freedos_links_dos.png)](images/anti_ai_freedos_links_dos.png)
- [ ] Figure 4. Links2 has a GUI mode that can be used on FreeDOS

There are only two issues I found, though. Number one, Links2's last update was 2 years ago, which is common for older, low-activity open-source projects, meaning we don't know for sure if the project's stance is anti-AI until they either explicitly say so later or just drop AI-generated code.

Second, FreeDOS, despite being anti-AI, [had received 2 AI-related commits to a data file](https://www.mail-archive.com/search?f=1&l=freedos-devel@lists.sourceforge.net&o=newest&q=date:20260525), which may turn some people off, depending on the case (in my opinion, this is a non-issue).

But more importantly, it seems like it is still not passing because we are building on something, and we are not certain whether it is free of AI taint or not (except for FreeDOS itself, of course), although, for sure, FreeDOS allows you to run legacy applications long before LLMs being used for generating code were a thing. Maybe this is also a good option for such an impossible task.

## Conclusion

Overall, I think the experiment does show three things. One is that LLM-generated code is becoming more and more prevalent in software development, to such an extent that it is harder to avoid using it (unless, probably, you're using an old, frozen version of an OS ecosystem). Second, even if the developed software is AI-free, the underlying libraries and dependencies used by an application may not be. How can you reconcile that with such a mindset? Or perhaps you just have to accept this challenge.

Lastly, finding a non-tainted AI codebase is way harder than trying to go full FOSS back in the day. I remember back in 2012 when I went for a full FOSS stack, starting from Ubuntu 12.04 (I remember it was the first version of Ubuntu I tried where sound worked out of the box for me), and then from my IDE to office documents back when I was an undergrad, all using FOSS software from there on out. Back then, FOSS software changing its license didn't happen that often (although, thanks to AI, some projects have felt compelled to change their licensing, like [Asahi Linux](https://asahilinux.org/2026/11/progress-report-7-3/), while others have gone closed-source altogether, like [Canario Terminal](https://rapha.land/closing-canario-terminal-source-code/), partly due to the increasing burden of AI-generated contributions). With AI, existing applications become disqualified the moment they get tainted.

It is a worthwhile experiment that does answer an important what-if for an extremist option. It does certainly spell doom for people with this mindset, since if my Level 3 setup is not enough and compromise is not an option, then maybe what is left is just to no longer use the computer at all.

Also part of my realization is that even though I jumped on the AI bandwagon the moment it first came out, keeping a non-AI project is important not only for personal growth as a software developer, but also to inspire others about this. I do admit that I do some coding escapades without AI to ensure I don't skill-rot in coding, mainly grinding through sites like HackerRank for fun, and now this experiment made me realize that keeping one AI-free project might not be a bad idea. I think maybe my other project [DosboxStagingReplacerForGOGGalaxy](https://github.com/Shin-Aska/DosboxStagingReplacerForGOGGalaxy) is a good candidate since barely anything is going on in there. Although I am pro-AI, it does kind of feel bad when an anti-AI extremist doesn't even have such an option to go for software that is not tainted by LLM code.

But perhaps, too, an anti-AI extremist could be okay with human-made code that has AI influence due to AI being used for research, mentoring, or something similar.

## Transparency

I originally wrote this article on November 2, 2026, and kept rewriting it over and over until I got the whole document right. Normally, when I write blog articles these days, I just converse with an LLM about what I want to write, what I envision the structure of the documents to be, and provide it with screenshots, but on this one, the only AI assistance used was checking the grammar (and editing the images related to this article, including the article's thumbnail).

Obviously, if you're reading this, it means you can't take me as an anti-AI authority since I already admitted earlier that I am a proponent of AI-assisted development. To be fair, I have been an AI guy long before big data was a thing. Back when MATLAB was the king of AI prototyping (now it's Python). I am writing this article not to appeal to the anti-AI extremist, but to experiment and see what can be done, granted that one must go on an anti-AI crusade.