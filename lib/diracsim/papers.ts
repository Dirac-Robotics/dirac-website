export const papers = [
  {
    slug: "reconstructing-the-physical-world",
    number: "001",
    type: "WHITE PAPER",
    title: "Reconstructing the physical world from the data we already have.",
    shortTitle: "Reconstructing the physical world.",
    summary: "A proposed approach to turning video, geometry, and robot interaction into usable simulation.",
    kind: "scene" as const,
    tags: ["Real-to-sim", "Scene reconstruction"],
    sections: [
      { title: "Abstract", text: "A useful simulation needs to explain how a scene behaves, not only how it looks. This concept paper outlines a data-agnostic reconstruction pipeline: use the evidence available, represent what it tells us about geometry and dynamics, and make uncertainty visible where that evidence is incomplete. The intended output is an editable scene with a robot model, physical objects, and explicit assumptions." },
      { title: "Start with the evidence", text: "A scene video can reveal layout and motion. A robot CAD file provides geometry and, sometimes, assembly constraints. Telemetry provides joint states, actions, and observed responses. These inputs carry different information. A reconstruction pipeline should use each source for what it can support, instead of requiring every team to collect the same dataset. A CAD file alone does not establish the surrounding scene; missing information must remain explicit." },
      { title: "Recover structure and behavior", text: "Geometry is the starting point. Objects also need collision shapes, mass estimates, joint constraints, contact behavior, and material parameters. Articulated objects require a consistent link structure. Deformable objects need a representation that can explain their observed response. These quantities should be inferred jointly where possible, while recording which estimates are measured, inferred, or supplied by a user." },
      { title: "Evaluate on held-out interactions", text: "Visual similarity is insufficient evidence of physical accuracy. A proposed evaluation should replay interactions that were not used during fitting, then compare motion, contact events, and task outcomes. Separate results should be reported for rigid bodies, articulated mechanisms, and deformable materials. The framework below illustrates the intended reporting structure; no experimental results are claimed in this draft." },
      { title: "A scene you can inspect and use", text: "The final scene should remain accessible to the researcher. Robot links and joints belong in an inspectable URDF, physical assumptions should be editable, and reconstructed objects should retain their provenance. Downloading a simulation is only useful when its limitations are as clear as its geometry." },
      { title: "Open questions", text: "How much interaction is enough to identify a material? Which parameters remain ambiguous from video alone? How should reconstruction uncertainty affect policy training? These questions define the proposed work. This sample document demonstrates the reading experience and does not describe a validated model or published study." },
    ],
  },
  {
    slug: "robot-structure-from-interaction",
    number: "002", type: "TECHNICAL NOTE", title: "What interaction tells us about a robot.", shortTitle: "What interaction tells us about a robot.",
    summary: "Links, joints, and the evidence needed to reconstruct a usable robot model.", kind: "joints" as const, tags: ["URDF", "System identification"],
    sections: [
      { title: "A moving system leaves evidence", text: "A robot in motion exposes relationships that a single image cannot. Repeated trajectories can constrain joint axes, link relationships, and motion limits. This sample technical note sketches a route from recorded interaction to a structured robot model." },
      { title: "Combine geometry with motion", text: "CAD can provide a geometric prior, while telemetry can describe joint positions and timing. Video offers an external observation of the same motion. Synchronization and coordinate conventions matter: inconsistent frames can produce a visually plausible but mechanically invalid reconstruction." },
      { title: "Validate the structure", text: "A proposed validation should compare forward kinematics against held-out motion, check joint limits, and inspect collision geometry. Parameters that cannot be identified from the supplied evidence should remain editable and clearly marked as uncertain." },
      { title: "From estimate to URDF", text: "The target is an inspectable description of links, joints, inertial properties, and collision shapes. Export should include both the robot model and a record of its assumptions. This is a sample research layout, with no experimental results or release claims." },
    ],
  },
  {
    slug: "beyond-rigid-geometry",
    number: "003", type: "RESEARCH DIRECTION", title: "Beyond rigid geometry: learning how materials respond.", shortTitle: "Beyond rigid geometry.",
    summary: "Representing deformation, contact, and material response in reconstructed scenes.", kind: "cloth" as const, tags: ["Deformables", "Contact dynamics"],
    sections: [
      { title: "Shape is only one observation", text: "Two objects with the same visible shape can respond very differently to contact. Flexible fabric, elastic tubing, and compliant packaging need more than a surface mesh. This sample research direction explores how interaction could constrain material behavior." },
      { title: "Observe response under contact", text: "A useful capture records both the imposed action and the resulting motion. Force measurements, when available, can reduce ambiguity. Without them, multiple parameter combinations may explain the same trajectory, and the reconstruction should communicate that uncertainty." },
      { title: "Test beyond the fitting sequence", text: "The proposed test is generalization to a different interaction: a new grasp, a new contact location, or a different applied load. Evaluation should account for motion and contact, rather than relying on image similarity alone. No measurements are presented in this sample." },
      { title: "Make the model useful", text: "Researchers need control over resolution, material assumptions, and simulator compatibility. A downloadable model should preserve those choices so the scene can be adapted to the task. This document illustrates a future research page, rather than a published finding." },
    ],
  },
];
