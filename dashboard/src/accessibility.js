export function labelPanelWithHeading(panel, heading, id = "detailTitle") {
  heading.id = id;
  panel.setAttribute("aria-labelledby", id);
  return heading;
}
