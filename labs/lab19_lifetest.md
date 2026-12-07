---
title: "Lab 19. Turning a life test into a lifetime"
parent: Hands-On Labs
nav_order: 19
permalink: /labs/lab-19/
---

# <span class="chapnum">Lab 19 · Heat, stress and reliability</span>Turning a Life Test into a Lifetime

Analyse an accelerated life test in which some lasers fail and the rest are still running at the end: plot it, fit it with the survivors included, extrapolate it to the use temperature with a confidence bound, and plan the qualification test that would prove a ten-year life.
{: .chapterlead }

<div class="tbox tbox-objectives" markdown="1">
<div class="tbox-title">In this lab you will</div>

- plot failures on lognormal probability paper with median ranks (Section 31.2);
- fit a lognormal life by maximum likelihood with censored survivors, and see what leaving them out does (Section 31.5);
- fit three temperatures at once with an Arrhenius–lognormal model, and move the median life to 40 °C (Section 31.4);
- put a one-sided 90 % lower bound on that life from the profile likelihood;
- size a zero-failure qualification test for a ten-year B1 life (Section 31.6).

</div>

## What you need

- [Chapter 31]({% link chapters/31_reliability.md %}), Sections 31.2 to 31.5.
- Python 3.11 or newer with NumPy and Matplotlib.
- The script <a href="{{ '/labs/lab19_lifetest.py' | relative_url }}" download><code>lab19_lifetest.py</code></a>.
- About an hour.

{% include lab-playground.html n=19 %}

Run `python lab19_lifetest.py`. The test is synthetic: 30 lasers at each of three junction temperatures, 105, 125 and 145 °C, and 1.5 times the use current, run for 6000 h. Their lives are drawn from the wear-out population of Worked Example 31.3 (lognormal, median 1.064 × 10⁶ h at 40 °C, σ = 0.618, 0.61 eV, and a current exponent of 2). A laser that reaches end of life during the test is a failure; the rest are censored at 6000 h. Because you know the population the data came from, you can see how close each analysis gets.

## <span class="secnum">L19.1</span>The test and its survivors

`draw_test` draws the three groups. `ranks` gives Bernard's median ranks, $$(i - 0.3)/(n + 0.4)$$ for the $$i$$th failure among $$n$$ lasers. The survivors are not plotted, but they are counted in $$n$$: they hold the plotted failures down at the percentages they really represent.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint A</div>

At 145 °C the median life is 1,620 h and all 30 lasers fail. At 125 °C it is 3,792 h: 24 fail and 6 are still running. At 105 °C it is 9,710 h, longer than the test: only 8 fail and 22 survive.

</div>

## <span class="secnum">L19.2</span>One group at a time

`fit_group` maximises the censored log-likelihood of Section 31.5 with a small Nelder–Mead search; `fit_failures_only` takes the mean and standard deviation of $$\ln t$$ over the failures alone.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint B</div>

With the survivors, the medians come out at 8,866 h (105 °C), 3,932 h (125 °C) and 1,491 h (145 °C), with σ of 0.60, 0.50 and 0.53. From the failures alone, the 105 °C group gives 4,352 h and σ = 0.38: half the median and too narrow a spread, because it keeps only the 8 shortest lives of 30. Where every laser failed, at 145 °C, the two methods agree.

</div>

## <span class="secnum">L19.3</span>All three temperatures together

`fit_joint` fits one model to all 90 lasers: $$\ln t_{50}(T) = \mu_{40} + (E_a/k)(1/T - 1/T_{40})$$ with a common σ, three parameters in all. Multiplying by $$1.5^2$$ moves the median from the stress current to the use current. `profile_low_mu40` finds the one-sided 90 % lower bound on $$\mu_{40}$$: it lowers $$\mu_{40}$$ until twice the drop in the best log-likelihood, re-maximised over the other two parameters, reaches 1.642, the 80 % point of a chi-square with one degree of freedom.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint C</div>

The fit gives $$E_a$$ = 0.598 eV and σ = 0.540, and a median life at 40 °C and the use current of $$9.18\times10^5$$ h, 105 years (the population's is 121 years). The 90 % lower bound is $$5.16\times10^5$$ h, 59 years. The wear-out rate at 10 years is 0.65 FIT from the estimate, 38 FIT from the bound and 2.1 FIT in truth: the estimate's narrower σ makes the early failures look rarer, and the bound, which takes in the uncertainty of the median, covers the truth. At 15 years the three are 8.6, 229 and 16 FIT.

</div>

## <span class="secnum">L19.4</span>Planning the qualification

`lasers_needed` is the plan of Section 31.5. A B1 life of ten years means that at most 1 % of the lasers fail by $$t_B$$ = 87,660 h, so the median must be at least $$t_B\,e^{2.326\sigma}$$. If the population had exactly that median, each laser would survive a test of $$T$$ hours at an acceleration AF with probability $$1 - F(\mathrm{AF}\cdot T)$$; a test in which all $$n$$ survive rules that population out with confidence CL when $$[1 - F(\mathrm{AF}\cdot T)]^n \le 1 - \mathrm{CL}$$.

<div class="tbox tbox-specnote" markdown="1">
<div class="tbox-title">Checkpoint D</div>

With the fitted 0.598 eV, 85 °C accelerates by 16.2 over 40 °C, and with the fitted σ a zero-failure test needs 152,949 lasers for 2000 h, 344 for 5000 h and 19 for 10,000 h. The number collapses once the test, times its acceleration, reaches the ten years to be shown (Figure 31.5b).

</div>

<figure id="fig-l19-1">
  <img src="{{ '/assets/figs/lab19_expected.png' | relative_url }}" style="width:760px" alt="Three plots from the lab script. Left: failed percentage on a lognormal probability scale against time to end of life on a logarithmic axis for three groups of 30 lasers, at 145 degrees (all 30 failed), 125 degrees (24 failed) and 105 degrees (8 failed), each with a straight joint-fit line; a dotted line marks the 6000 hour end of the test. Middle: median life at the use current on a logarithmic axis against 1000 over temperature: the three groups' medians on a straight line with activation energy 0.60 electronvolts, extended to 40 degrees, where a triangle marks the 90 per cent lower bound and a square the true value just above the line. Right: wear-out rate in FIT on a logarithmic axis against years at 40 degrees for the estimate, the lower bound and the truth, all rising with age, the bound highest.">
  <figcaption><span class="capnum">Figure L19.1.</span> <strong>What the script draws.</strong> (A) The three groups on lognormal probability paper, with the lines of the joint Arrhenius–lognormal fit. (B) The groups' medians, moved to the use current, against 1/T, and the joint fit extrapolated to 40 °C with its 90 % lower bound and the true value. (C) The wear-out rate at 40 °C predicted by the estimate and by the bound, and the truth.</figcaption>
</figure>

## Exercises

1. **Drop the survivors.** Fit all three groups to their failures only (pass empty survivor arrays to `fit_joint`). What activation energy, median life at 40 °C and 10-year failure rate do you get?
2. **Another test.** Change `SEED` to 1, 2, 3, 4 and 5 and rerun. How much do the activation energy and the median life at 40 °C scatter between tests of the same population?
3. **A smaller plan.** With the fitted activation energy and σ, how long must a zero-failure test at 85 °C run for 50 lasers to show the ten-year B1 life?

<details markdown="1">
<summary>Answers</summary>

1. $$E_a$$ = 0.416 eV, σ = 0.475 and a median of 20 years at 40 °C, with 3,800 FIT at 10 years. Without its 22 survivors the 105 °C group looks much shorter-lived than it is, which flattens the Arrhenius line and makes everything at 40 °C look far worse.
2. The activation energy comes out between 0.59 and 0.72 eV, and the median at 40 °C between 90 and 287 years, against 0.61 eV and 121 years in truth. The extrapolation from 105–145 °C down to 40 °C is long, so a small error in the slope becomes a large one at the end; the lower bound is there to cover it.
3. About 7,600 h, which stands for 14.1 years at 40 °C. The test must cover more than the ten years to be shown, because 50 lasers can only rule out a fraction failed of about 4.5 %, not 1 %, at the test's own equivalent time.

</details>

## Going further

- The `lifetest` demo of [Section 31.5]({% link chapters/31_reliability.md %}#315turning-a-life-test-into-a-lifetime) runs one group of this kind live: change the number of lasers, the test time, the stress and the assumed activation energy.
- [Lab 18]({% link labs/lab18_stop.md %}) computes the junction temperatures that set the use condition in Section 31.11.
- The NIST/SEMATECH e-Handbook, chapter 8, treats censored data, probability plotting and life-test planning in more depth.
