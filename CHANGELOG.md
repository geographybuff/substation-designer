# Changelog

All notable changes to Substation Designer are documented here. The project follows
[Semantic Versioning](https://semver.org/); each release is a git tag `vX.Y.Z` with Windows and web
builds attached on the [GitHub Releases page](https://github.com/geographybuff/substation-designer/releases).

## [Unreleased]

### Added
- New project 9, Over the Easement: a buried gas pipeline crosses the site between the incoming 69 kV
  line and the station, and nothing may be built on it. Choose rigid or strain bus: strain bus can
  span the easement between dead-end structures, but needs 50 % more phase spacing and clearance and
  a structure at every end and corner, so the rest of the station is best built with rigid bus.
- Strain bus (projects with the bus choice): a Strain bus tool, and a Construction choice for any
  bus in the Inspector, which shows its structures, sag and tension. The review checks that its
  dead-end and angle structures stand on clear, buildable ground inside the fence, that no span is
  too short to string, and that its wider clearances are kept (§4.9). Every span is strung with the
  same tension per metre of span as the bulletin's worked example (§4.12.2.9), so it sags the same
  fraction of its length, and spans that would need more than 13,350 N (about 91 m) need another
  structure (§4.12.1.7). In 3D it hangs in catenaries from H-frame structures with
  insulator strings and slack taps to the equipment. A new Field Guide article compares the two.
- Sound. Each piece of equipment plays about two seconds of its normal operating sound as you place
  it: transformers and regulators hum at 120 Hz (twice the 60 Hz system frequency) with harmonics,
  louder for bigger transformers and with fan noise when forced-air cooled; regulators change tap;
  breakers charge their spring and close; reclosers clack; disconnect switches swing shut; buses,
  fences and erasing have their own short sounds.
- Energizing a design you can hear: a sound design closes in switch by switch and the transformer
  hums up. Energizing one with critical findings turns its worst physical failure into an arcing
  fault at that circuit's own voltage and fault current: equipment or bus rated below the bus voltage
  flashes over, too-small clearances flash over between phases or to ground, a device that cannot
  interrupt the fault fails, and an unprotected transformer faults internally. The arc pulses at
  every current zero and lasts as long as the device that would really clear it takes: power fuses
  blow in about two cycles, a recloser trips, recloses onto the fault and trips again, a breaker
  trips in about seven cycles, and with nothing in the station the arc burns until the far end of
  the line trips (and the transformer tank ruptures). The Results screen says what you heard and can
  replay it.
- Real recordings layered over the synthesized sounds: a high-voltage transformer's hum, corona from
  a 500 kV substation, a 280 kV flashover, a 20 kV power arc, a large three-phase switch, a service
  breaker tripping and latching, a steel blade seating, a gate for the fence. Each clip lines up with
  the event it accompanies (the breaker's close, each arc's ignition and each trip). Recordings made on
  50 Hz power are sped up to 60 Hz so every hum and arc pulses at 120 Hz like North American equipment.
- Every sound, synthesized or recorded, is set to one loudness scale (ITU-R BS.1770): placing any
  piece of equipment sounds about as loud as any other, a big transformer or arc is only a little
  louder than a small one, and a fault is louder than equipment but never startling.
- Settings → Audio: sound on or off, and volume. The Credits screen lists each recording with a link
  to its page.

### Changed
- 3D view: the early projects keep one Bus tool, and the 3D view builds each bus as a real station
  would. A short straight connection between two pieces of equipment (or down from a bus) hangs as a
  taut flexible jumper with no posts of its own, taut enough that its phases never swing into each
  other's clearance; everything else is rigid tube on supports. Where buses at two levels meet, each
  phase drops on a flexible loop instead of a rigid riser.
- Tutorial: a step that asks for one voltage now highlights only that toolbox entry (First Light's
  primary disconnect switch pulses the 69 kV entry, not the 12.47 kV one).
- Keep the Lights On tutorial: the voltage regulation step finishes as soon as bus regulators are
  connected to the transformer's low-voltage terminal (or the transformer has a load tap changer),
  without waiting for the feeder bays. It shows a one-line diagram of bus regulation.
- Recloser bypass steps (Keep the Lights On, Mobile Ready) explain that the bypass runs alongside
  the bay, show the bypass diagram, and list what is still missing bay by bay: feeders without a
  recloser, hook stick switches wired in series with a feeder or left closed, and reclosers with no
  bypass yet.

### Fixed
- 3D view: every rigid bus now stands on bus supports. Short buses between two pieces of equipment
  (such as transformer to regulator) no longer float in mid-air; a bus that ends at equipment has a
  support just behind its end, with the flexible jumpers hanging from there.
- 3D view: where buses meet, the supports stand the same distance either side of the junction, on
  the upper bus and on the bus that taps or crosses beneath it, clear of the other bus's phases.

## [0.4.0] - 2026-11-22

### Added
- Campaign help: every finding and every unmet objective in the Review tab has a "Help me fix this"
  link with plain-language steps in game terms, a small one-line diagram where it helps (feeder bay,
  recloser and regulator bypass, transformer primary, arresters, straight terminal entry, taps,
  mobile pad, sectionalized bus), a Field Guide link, and a Show me button that selects and frames
  the equipment involved, pulses the right toolbox entry and turns on the relevant overlay.
  Mechanical fixes offer a one-click button that can be undone: assigning a getaway to a free
  feeder, lining equipment up with its bus, choosing a standard recloser rating or an adequate
  interrupting rating, ticking the usual feeder and transformer relays, regulator arresters and
  bypass switches, and installing the ground grid. Settings → Show tips turns this off.
- Tutorials for projects 2-8 that walk through each project's new ideas (voltage regulation and
  recloser bypass, shielding and arresters, mobile pad and removal routes, N-1 and the sectionalized
  bus, the ground grid, the ring bus and line relaying, altitude corrections), each step with a
  Show me button and a "Still needed" list.
- New check: the phases of one bus need Table 4-7 metal-to-metal clearance from each other too, so a
  jog or U-turn shorter than two phase spacings is flagged (critical).
- New check: a bus that enters a terminal from the side squeezes the phase connections together; run
  the bus straight out of the terminal (major).
- Alignment guide: equipment placed or dragged within 0.75 m of the line of a terminal or bus in front
  of it snaps into line, so buses run straight in.

### Changed
- First Light tutorial: the feeder-bay step now says there are two feeders, explains that a feeder is
  the outgoing line ending at a Feeder Getaway, how to branch a bus, and lists what is still needed.
- Plan view draws the three phase lines with mitred corners (the same geometry as the 3D view).

### Fixed
- 3D view: a bus junction looked different depending on the order its buses were drawn in. Runs are
  now split where one ends on another, the straightest pair forms the main run, a second straight
  pair passes beneath it with one riser per phase, and other branches tap in. Junctions at a corner no
  longer put risers on the wrong phase or make buses appear to pass through each other, and bus
  supports keep clear of junctions.
- 3D view: jumpers from a bus to a terminal pair each phase with the nearest bushing instead of
  crossing at random.
- Objectives no longer show as met before there is anything to judge: on an empty design, or with
  feeders, lines or the transformer not yet connected, they stay open with a note such as "connect
  every feeder first". Shielding, arresters, clearances, the expansion area and removal routes need
  the equipment (and fence) they are about.
- A feeder getaway with no bus on its terminal is now flagged as not connected; before, placing
  getaways anywhere satisfied "Serve the feeders".
- Line protection no longer fails because of the minor distance-relay advice at 69 kV and above.
- Only an energized station service transformer satisfies the AC auxiliary check, and only connected
  capacitor banks count toward a kvar objective.
- Ground grid findings are no longer reported twice (burial depth, thin surface layer). A missing
  surface layer is one minor finding where the project offers surfacing (section 9.10.2 step 7)
  instead of an info note plus a separate minor advice.

## [0.3.0] - 2026-11-21

### Added
- Project 7, *Ring Around*: a 115 kV ring-bus switching station with four lines and no
  transformation. Line protection is checked per protection zone, so meshed schemes (ring bus,
  breaker-and-a-half) are judged by the set of breakers that isolates each line or source
  (sections 4.6.4 and 12.4.2).
- Project 8, *Thin Air*: a 115/24.9 kV station at 2400 m (8000 ft), the bulletin's own worked example.
- High-altitude corrections above 1000 m (3300 ft): standard BILs are derated by Table 4-3 and the
  clearances of the selected BIL are used (section 4.9, Table 4-9), so footprints, bus heights and
  clearance checks grow; equipment is priced at the higher insulation class. Transformer ratings
  derate per Table 5-2, continuous-current ratings per Tables 5-25, 5-41, 5-59, 5-34 and 4-10, and
  reclosers need a higher voltage class per the Table 5-59 voltage factor. A Field Guide article
  explains the procedure.
- Standard recloser ratings from Tables 5-60 (oil) and 5-61 (vacuum), chosen in the Inspector.
- Arrester MCOV selection (Eq. 5-7) and lightning protective margin check (section 5.8.7), shown in
  the Inspector.
- Chapter 3 design-process data and research notes; the 4 in. (0.10 m) minimum surface-layer
  thickness (section 9.10.2).
- New objective type: keep the (altitude-corrected) clearances.

## [0.2.0] - 2026-11-21

### Added
- 3D view of the substation (Tab) with Low/Medium/High graphics presets: renders only when something
  changes, honours the frame-rate cap, scales shadows, model detail, scenery, resolution and
  anti-aliasing. Low is about 13x lighter than High. Falls back to the plan view without WebGL; the
  desktop build keeps software WebGL when hardware acceleration is off.
- Ground grid design and safety evaluation following Chapter 9 (the IEEE Std 80 method): surface
  layer and Cs (Table 9-4, 3000 ohm-m minimum), tolerable touch/step voltage (50 kg), grid resistance,
  IG = Df x Sf x 3I0, GPR, mesh and step voltage, conductor sizing (Eq. 9-11), fence bonding and the
  3 ft perimeter rule.
- Protective relaying checks (Chapter 12): feeder, line, bus-tie and transformer relays, and the
  fuse-versus-relay transformer size guidance (section 12.4.4.1).
- Projects 4-6: *Mobile Ready* (mobile transformer provisions, removal routes, 24.9 kV),
  *Growing Pains* (two transformers, sectionalized bus with tie breaker, N-1, expansion space) and
  *Touch and Step* (ground grid design).
- Field Guide articles on grounding, relaying, arresters, reclosers, instrument transformers, site
  design, auxiliary systems, automation and communications, maintenance, and each bus scheme.
- Cited data for Chapters 6, 9, 12, 14-21 and sections 5.8-5.11.
- Arrester class check (station, intermediate, distribution; section 5.8.2).
- Mouse-driven editor interaction test in CI and the release gate.

### Changed
- Transformer impedances from Table 5-11 and fan-cooled ratings from section 5.2.2; regulator
  capability from Table 5-28; the bulletin's 1890 A figure for 3 in. aluminum pipe bus.
- Planned maintenance in the simulation follows its schedule instead of occurring at random.

## [0.1.0] - 2026-11-21

First playable release.

### Added
- Plan-view substation editor: place equipment at each system voltage, draw three-phase bus with
  terminal and junction snapping, fence the yard, add lightning masts and shield wires, undo/redo,
  autosave.
- Live design review with findings that cite RUS Bulletin 1724E-300 sections, tables and figures:
  - fence safety clearance zone (Fig. 4-21) and outdoor electrical clearances (Table 4-7);
  - feeder and transformer primary protection, isolation switches and bypass facilities (§4.3);
  - voltage regulation, surge arresters and arresters on the line side of fuses (§4.3.3, §4.3.5);
  - direct-stroke shielding by the fixed-angle method (Fig. 4-17) or rolling sphere (Eq. 4-1 to 4-3);
  - transformer ratings with fan-cooled stages and standard impedances (§5.2, Table 5-11),
    regulator range vs current (Table 5-28), interrupting and continuous ratings;
  - equipment removal routes (§4.2.6) and switching-scheme recognition with Table 4-1 costs.
- Reliability model and a narrated multi-year operations simulation (failure rates and costs are
  labelled game assumptions).
- Campaign of three projects — *First Light*, *Keep the Lights On*, *Thunderstorm Alley* — with a
  guided tutorial, plus a Sandbox.
- Field Guide with tables generated from the same cited data the checks use.
- Graphics settings with Low/Medium/High presets, resolution scale, frame-rate cap, animation and
  2D-only options; hardware-acceleration toggle on the desktop build.
- Windows desktop build (installer with license page, portable exe, zip) and a single-file web build.
- License acceptance required before installing (installer) and before playing (all builds).
- PolyForm Noncommercial License 1.0.0.
