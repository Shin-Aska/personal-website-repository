# In the 1st Degree Enhanced

*In the 1st Degree Enhanced* is my native port of Broderbund's 1995 courtroom game for 64-bit Windows and Linux. You can play it in the original 4:3 layout or use the extra room on a widescreen monitor for your case file.

You can [download the player](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/releases/latest), read the [player guide](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/main/docs/playing.md) or [browse the source on GitHub](https://github.com/Shin-Aska/InThe1stDegreeEnhanced). You'll need images of both English CDs. For each disc, select an ISO or the CUE file that goes with its BIN. You can mix the two formats.

## I ported a game to fix a stutter

I kept a Windows 3.1 virtual machine around for one game. For years, I was perfectly happy firing up VMware whenever I felt like playing it. Then, with a recent Linux kernel on my machine, the audio started stuttering.

I'd only run into this problem with old virtual machines. Windows 3.1 was the last one I had left. So I had a choice. I could spend some time figuring out what was wrong with the audio in VMware, or I could reverse engineer the game and write a native player for Windows and Linux.

Obviously, I went with the easier option. 😁

I first heard about *In the 1st Degree* on *The Computer Chronicles*. Remember the days of CD-ROMs and DVDs, when one of the selling points of a game was that you could watch somebody talk to you in a little window on your computer?

Now, before you start computing my age, I was watching the show on YouTube. I can't remember if it was 2006, 2007 or 2008. I was bored one day and stumbled across an old episode. Somebody had uploaded what looked like the entire series. The episode featuring the game, [Greatest Computer Games](https://archive.org/details/CC1308_greatest_games), originally aired in 1995. The demo starts about a minute and 54 seconds in.

You play the prosecutor in a San Francisco murder case. You interview witnesses, go over the evidence and eventually take the case to court. I like visual novels, and to me this plays very much like one. You can sit there looking at two perfectly reasonable ways of asking somebody a question and wonder which one is going to get you into trouble later.

- [ ] [![Ruby sitting in her studio with the Gun topic selected and two questions underneath](images/degree-ruby.png)](images/degree-ruby.png)
- [ ] Figure 1. Ruby's interview in *In the 1st Degree Enhanced*. See that little blue speaker beside each question? It gave me a very good reason to keep the original game running during development.

## How hard can it be to play a bunch of movies?

I had come across the game in [ScummVM's Mohawk detection table](https://github.com/scummvm/scummvm/blob/master/engines/mohawk/detection_tables.h#L1528-L1556). ScummVM could identify the English and French releases. Both entries carried the rather unfortunate description <code>GAME_NOT_IMPLEMENTED</code>.

My first objective was to get it running on modern Windows. I used AI to help me work through the disassembly and write the first prototype. We made heavy use of DOSBox-X for debugging, and parts of that early setup still depended on it. The interface was very much a work in progress.

I already knew I would have to deal with QuickTime. It was right there in the system requirements. What I underestimated was how much of the game depended on Windows 3.1. I was looking at a 16-bit Windows executable with segmented addresses, calls into Windows, timers and a menu bar supplied by the operating system. Opening a movie file in a media player told me very little about when the game was supposed to play it.

Take the first question in the screenshot above, "Did Zack have a gun?"

Click the speaker and you get to hear yourself ask the question. You can listen to the other one, change topics or leave. As far as Ruby is concerned, you haven't asked her anything.

Click the text while the preview is playing and the voice continues from where you left off. Let the preview finish first and Ruby can answer immediately. Once you've committed to the question, you can skip her reply. You still have to live with the answer.

Then there's the timing. In the [test for this particular question](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/tests/test_story_player.hpp#L1723-L1783), I stop the clock at 776 milliseconds. Ruby is still sitting there in her old pose. Advance the clock by **one millisecond** and the game puts a 280 × 236 image of her over the room. You're still talking.

How does the original decide when to do that? It takes the size in bytes of the recorded question, **including the header**, subtracts 11,000, clamps negative results to zero and divides by 11 using integer division. That's the delay in milliseconds. I could have played the audio perfectly and still gotten the conversation wrong.

## What the two CDs actually contain

There are 414 QuickTime movies across the two English CDs. The instructions for putting a conversation together are scattered across the Mohawk resource archives and the executable.

A topic points to a set of questions. Each question can have as many as three possible answers. The interesting bit is that the game keeps a score for your case and a separate value for each witness. The code can use either one to select an answer. All 313 questions on these discs use the witness value.

For example, with question 2041, a witness value of 34 gives you answer 2126. Increase it by one and you get 2037. At 40 you get 2036. An answer is a record of 17 big-endian 16-bit words. Among other things, it can select a sequence of scenes, change both scores, hide a question and make another one available.

Going back to Ruby, [try asking her about Zack's gun first](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/tests/test_disc_case.cpp#L222-L230). That's question 2003. You get answer 2000, which queues scene sequence 2004 on Disc 1. Leave the studio and come back. The two questions under Gun are now 2004 and 2002. The game remembers what you asked even if you never sat through the reply.

One of my favorite details is that the [native player still reads the original executable](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/disc_case.cpp#L60-L85). Disc 1 has an uncompressed copy called <code>DEGREE.EX_</code>. I check the file size and SHA-256 digest before reading values at known offsets. For instance, the duration of the title screen comes from segment 19, offset <code>0x2F6</code>. The file is data as far as the port is concerned. No Win16 code executes.

I rewrote the player in C++ using SDL3. It can read ISO images and BIN/CUE pairs directly. FFmpeg gets a set of read and seek callbacks into the disc image, so there's no need to mount either CD or extract the movies.

Even then, there's a catch. A QuickTime movie can have an edit list that tells the player which portions of a recording to present and in what order. In <code>412.MOV</code> there's a short stretch of silence followed by a jump backwards. The [movie reader](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/cue_movie.cpp#L100-L136) lets FFmpeg decode the underlying audio and video, including reference frames preceding a cut. The player applies the edits once, after decoding.

At this point I could already play the game. This was version 1 as far as I was concerned.

So why did it take me so long to release it?

## Maximizing the window

My proof of concept ran in a small window. You could maximize it, which was a good way of finding out how many things I had forgotten to scale.

Once I got everything to scale, I had another problem. I was now looking at a very large version of a very small movie. The three trips to visit the witnesses, for example, are 256 × 192 pixels each.

As best as I can remember, I started with basic linear scaling. Then I added **Soft**. It looks at the four pixels immediately above, below and to either side of a pixel. Neighbors with similar colors get more say in the result. I then double the dimensions using Catmull-Rom interpolation. It got rid of some of the roughness, but to my eyes the picture was too blurry.

I wondered if something along the lines of AMD's FidelityFX Super Resolution (FSR) would work better. What I ended up using for **Smart Upscale** was [FSRCNNX](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/neural_upscale.cpp#L437-L447), a convolutional neural network. For every input pixel it predicts four brightness values, one for each pixel in the enlarged 2 × 2 block. The shader interpolates the color separately.

Pause the game with Space and you can switch between all four filters with F5 through F8. Here is the exact same frame on the way to Ruby's studio. Follow the rails up the hill, then look at the red vehicle on the left.

- [ ] [![Original street frame with blocky diagonal rails and a red vehicle at the left edge](images/degree-travel-original.png)](images/degree-travel-original.png)
- [ ] Figure 2a. **F5 · Original.** The source movie fitted to the window.

- [ ] [![Soft filtering smooths the rails and the outlines of the parked cars](images/degree-travel-soft.png)](images/degree-travel-soft.png)
- [ ] Figure 2b. **F6 · Soft.** Look at the edges of the parked cars.

- [ ] [![Smart Upscale on the same frame with sharper rails and car outlines](images/degree-travel-smart.png)](images/degree-travel-smart.png)
- [ ] Figure 2c. **F7 · Smart Upscale.** This is the default when you first run Enhanced.

- [ ] [![Neural Restoration on the same frame with more continuous rails and smoother pavement](images/degree-travel-restored.png)](images/degree-travel-restored.png)
- [ ] Figure 2d. **F8 · Neural Restoration.** Follow the two rails from the bottom left toward the intersection.

Smart Upscale did a pretty good job. Look at the little squares on the sunlit pavement under F7, though. F8 cleans those up quite nicely. Now look at what F8 did to the leaves above the red car. Which version do you prefer?

I could still see color banding and a greenish tinge in places. And Smart Upscale only handled the movies. What was I going to do with all the still photographs?

It's tempting to blame all of that on the game being 16-bit. That's the Windows programming environment. The picture has its own set of problems. The street outside Ruby's studio, for example, is a 632 × 472 still that uses 231 different colors. A wall can have little dots of alternating colors to suggest a shade that isn't in the palette. Sharpen those dots and suddenly there's something very wrong with the wall.

## Neural Restoration

My first attempt at Neural Restoration was to let a neural network handle the whole picture. Some of the faces came out surprisingly well. At least, that was what I thought when I was looking at screenshots.

Then I pressed Play.

The faces would sometimes warp as the actors talked. Some of the artifacts were downright disturbing. And of all the places this could happen, it had to be in a game where you spend most of your time staring at somebody's face trying to figure out if they're lying to you.

### Where do you get a 4K copy of a 1995 game?

I don't have the original footage. What I do have are two CDs full of very small movies. So how do I show a neural network what a good upscaled version of Ruby is supposed to look like?

One of the things I did was take screenshots of the game and ask ImageGen to recreate them in 4K. This actually worked quite well for getting a more detailed picture of a face. Whether it was the *same* face making the *same* expression was another matter altogether.

Suppose Ruby has her mouth slightly open in my screenshot and the 4K recreation has her lips together. If I use the screenshot as my input and score the network against the recreation, what happens when it correctly leaves her mouth open? I penalize it for getting the answer right.

Take the [6× model](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/docs/ai-remastered.md#training-history). For every pixel I give it, I want a block six pixels wide and six pixels high. To train it, I started with **two copies of the recreation**. I kept one as my reference. I took the other one and deliberately ruined it.

- [ ] [![A 4K recreation branches into a degraded input and a clean target. The difference between the prediction and the target guides the next weight update.](images/degree-training.png)](images/degree-training.png)
- [ ] Figure 3. A simplified training cycle for the 6× model. Both copies have the window in exactly the same place. The window is an illustration.

I used eight of these studies at six different scales, varying the blur, Cinepak compression and palette dithering. I ran the reduced images through the player's 2× models so the 6× network would see the same sort of intermediate picture it would get during a game. I also used 128 pairs of consecutive frames from eight actual movies to help constrain changes in brightness and motion.

That gave me a way to measure how well the network could reconstruct a picture I'd deliberately degraded. I still couldn't tell you if Ruby actually had that extra eyelash.

### What does a convolution do?

Let's go back to the picture of the street. Suppose I want to find the edge of a building against the sky. For simplicity, I'll throw away the color and give each pixel a brightness between 0 and 255.

Take a little square of nine pixels. Put another square of nine numbers, called a **kernel**, over it. Multiply each pixel by the number sitting on top of it and add up the nine products.

- [ ] [![Three rows of brightness values 80, 80 and 140 are multiplied by weights minus one, zero and plus one. Each row contributes 60, for a total of 180.](images/degree-convolution.png)](images/degree-convolution.png)
- [ ] Figure 4. One position of a 3 × 3 filter. I picked these weights to make the arithmetic easy. The result measures an edge.

Each row gives me 140 minus 80, or 60. Three rows give me 180. If all nine pixels are 80, I get zero. If I make the right column darker than the left, the result goes negative. So I already know something about the strength and direction of an edge.

Move the square one pixel to the right and do it again. Repeat that over the whole image and you get a map of where this particular filter responds. Use a different set of weights and you can pick up a different pattern.

In a [convolutional layer](https://docs.pytorch.org/docs/stable/generated/torch.nn.Conv2d.html), I can have a whole set of these filters working on several input channels. A nonlinear function changes how strongly the responses pass through to the next layer. That layer can then combine them. Think of how several short edges might line up to form the corner of a window.

Now, who comes up with all those numbers? In the example above, I did. In the actual network I let [PyTorch work them out during training](https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html). I measure the error in the prediction, work backwards through the layers to find how each weight affects that error, then let the optimizer adjust the weights a little. The 6× model went through 97,500 updates over five stages.

You only have to do the forward part when you play. I trained the later models on an RTX 4060 and shipped the resulting weights. The player runs them locally using OpenGL 3.3. ImageGen, Python and my collection of 4K pictures can stay on my end.

### Why I wanted to overfit

If you're familiar with machine learning, you've probably been told to avoid overfitting. A network can get very good at the examples you train it on and do a lousy job the moment you give it something new.

Well, how well does my travel filter handle a fourth trip across San Francisco? I have no idea. **There are only three trips on the CDs.**

When I say I wanted to overfit, I mean I was quite happy to specialize the models for these two CDs. I could live with the results looking terrible on somebody else's game. What I couldn't live with was Ruby looking fine in the frame I trained on and changing faces halfway through her next answer.

So I still set aside clips to test it. The expanded 2× movie model trained on 2,607 pairs from 28 movies. Another 497 frames from six other movies went into the evaluation. For the travel filter, I kept 576 examples from separate sections of those three trips to see what happened a little farther down the road.

I also stopped asking the same network to solve every problem. I could give the 69 distinct background photographs their own model to deal with the palette dots. For the actors, I wanted a convolutional neural network (CNN) concentrating on the face and a separate model generating fine detail in the hair and clothing. Those two jobs have very different tolerances for artistic license.

### Finding Ruby

For starters, why spend time looking for Ruby's face on your computer when I can look for it once on mine?

During playback I sample a 16 × 12 grid of RGB values from the decoded frame. Those 192 samples and the dimensions give me a [signature I can look up](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/face_detail.inc#L19-L76) in a sorted table. The main table has 72,619 entries. A match gives me the position of the face, the distance between the eyes, the angle of the head and a confidence value.

If I simply counted the pictures I'd displayed, the first skipped frame could put Ruby's eyes in the wrong place. Looking at the pixels also means that if the decoder gives me a frame I don't recognize, I can leave the general upscale alone.

Both Smart Upscale and Neural Restoration use this information. I line up the eyes, sample a 128 × 128 square, run the face network on it and blend the 256 × 256 result back into the picture. That way, even when Ruby tilts her head, the network gets her eyes in roughly the same place. It also gets a measure of how much the crop has changed since the previous frame.

Neural Restoration has another pass for small faces. In one group shot the main lookup picked the person *behind* Ruby for 15 frames. That's a whole second at 15 frames per second. The small-face pass has its own [reviewed position](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/docs/ai-remastered.md#small-faces-in-neural-restoration), so it can still work on Ruby.

### Where the extra pixels come from

For an ordinary movie, [Neural Restoration](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/docs/ai-remastered.md#movies-and-still-photographs) starts with the current red, green and blue values and a measure of how much the brightness has changed since the previous frame. Five layers with 24 channels each predict corrections to a bilinear enlargement. Four output pixels times three color channels gives you twelve corrections per input pixel.

The next network uses the original and that 2× result to estimate 36 brightness corrections for a 6 × 6 block. A 284 × 264 interview can end up at 1704 × 1584 before I fit it to the window. The three driving sequences get their own model trained to deal with the block pattern left by Cinepak compression.

### Getting the shirt to move with the witness

I had a similar problem with hair and clothing, with the additional complication that a perfectly decent still image can look terrible in motion. If you add a weave to a shirt and the person moves while the weave stays put, it looks like you're watching the person through a screen door.

Here's how specific I got with the training. I spent 7,500 steps training a small RGB decoder on a study of Ruby. Then I **froze the decoder**. For another 4,500 steps I kept its weights fixed and adjusted the data representing four samples of hair and four samples of fabric.

At playback time the [character redraw pass](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/character_redraw.inc#L124-L223) uses the shading, color and outline in the current picture to decide where to add that texture. Hair and clothes have separate motion estimates. In three of Ruby's shots I even have two 48 × 40 grids describing how different parts move.

After all that work getting the face right, the last thing I wanted was for this pass to draw hair across it.

- [ ] [![An illustrated tilted head inside two overlapping rectangles. The teal outline stays upright and the dashed gold outline follows the tilt. Hair and shirt textures are added outside the protected area.](images/degree-face-guards.png)](images/degree-face-guards.png)
- [ ] Figure 5. The final texture pass leaves a pixel alone if it falls inside either rectangle. Look at the top left corner of the teal box. It's outside the dashed one, but those pixels are still protected.

I keep a copy of the picture **before** adding the hair and fabric. I use that copy to steady parts of the next picture that haven't moved. Otherwise I could end up carrying some of the shirt's old texture over to the next frame.

Did it work? In a [comparison with the preceding 6× build](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/docs/ai-remastered.md#face-protection-and-texture-shimmer), every sample inside the protected face regions matched across 1,169 movie frames and six stills. Outside those regions I did pick up a little more shimmer in grainy shots. That's the sort of thing I would have missed by comparing screenshots.

### A very obvious rectangle

Now look at Ruby's studio again. How much of that picture do you think is a movie?

- [ ] [![Ruby in the Classic layout with her studio filling the playfield above the original navigation strip](images/degree-classic.png)](images/degree-classic.png)
- [ ] Figure 6. The same interview in Enhanced's Classic layout. Follow the edge of the workbench behind Ruby. Where would you put the edge of the movie?

Part of the room is in a still photograph. A smaller movie of the witness can have its own compressed copy of the very same room. Restore the photograph and the movie separately and you can end up with a very obvious rectangle around the person talking.

The [compositor](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/scene_composite.cpp) compares the original pictures in 2 × 2 blocks. I only let the restored room show through matching areas connected to an outside edge of the movie. A patch in the middle of somebody's dark suit can be very similar to the wood panel behind him. I would prefer that my witnesses remain opaque.

### Tampering with the evidence

There is one place in a game about a murder trial where I really don't want generative AI filling in the blanks.

For the documents and photographs filed as evidence I use [a much simpler filter](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/src/artwork.cpp#L36-L55). Take a pixel with a red value of 100. Suppose the neighboring pixels suggest adjustments of 3 and 1. The enlarged block gets 97 and 101 on the first row, 99 and 103 on the second. Average those four numbers and you're back to exactly 100.

The same rule applies to green, blue and alpha. I checked all 11 evidence images by averaging the enlarged blocks back down before the final window scaling. Every original value survived.

## Can I run it on integrated graphics?

It would be pretty funny if I went through all this trouble to get rid of the stuttering in a Windows 3.1 game only to have it stutter on a much more expensive computer.

My target was Intel UHD graphics. I put the AI to work again helping me optimize playback. At 15 frames per second, I have about 66.7 milliseconds between pictures. I don't have to wait for those 66.7 milliseconds to be up before I start working on the next one.

The decoder can queue eight frames. With either neural filter the player can prepare one picture up to 75 milliseconds early and hold it until it's due. For movies with sound, I estimate how much audio has played by subtracting what's still in SDL's queue from what I've submitted. The video clock can then move by up to a millisecond per update to follow the audio.

How well did that work? In a [Linux test on Intel UHD Graphics 770](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/docs/ai-remastered.md#measure-playback), Smart Upscale presented all 75 frames of a five-second clip called <code>RA0062.MOV</code>. Neural Restoration presented 72. Across the three trips it managed 1,829 of 1,864 frames. I used SDL's dummy audio driver for this test, so what I'm measuring here is how many pictures made it to the screen.

Smart Upscale is the default. If you have two GPUs, you can pick which one to use in Settings.

- [ ] [![Settings showing the graphics processor, filter, video mode, monitor and layout selectors](images/degree-settings.png)](images/degree-settings.png)
- [ ] Figure 7. F10 opens Settings. This machine is using a GeForce RTX 4060. Changing GPUs requires a restart.

## What do I do with the black bars?

When I played in VMware, I had this 4:3 game in the middle of my widescreen monitor with a considerable amount of unused space on either side. Meanwhile, all the things I wanted to click on were competing for space underneath the picture.

I had to replace the Windows 3.1 menu bar anyway, so I borrowed the lettering, colors and highlighted shortcut keys from the bottom of the game. In the 16:9 layout I moved the case file to the right. Make the window wide enough in Adaptive mode and there's room for the topics and questions over there as well.

- [ ] [![Ultrawide interview with Ruby on the left and both the topics and questions stacked on the right](images/degree-ultrawide.png)](images/degree-ultrawide.png)
- [ ] Figure 8. Compare this with Figures 1 and 6. Same room, same witness, same two questions. The controls moved.

Classic 4:3 is still the default layout. I also added 12 achievements, so now I have a few more excuses to go through the case again.

## Why the first release is version 2

I released [In the 1st Degree Enhanced v2.0.0](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/releases/tag/v2.0.0) on December 27, 2026. You didn't miss a download. Version 1 was the proof of concept that let me play the game. Version 2 is the one I wanted other people to play.

If you're interested in how the trial works, I also wrote up [the case rules](https://github.com/Shin-Aska/InThe1stDegreeEnhanced/blob/v2.0.0/docs/disc-profile.md). Fair warning, that link spoils the endings.

And I still haven't had to fix the audio in VMware.
