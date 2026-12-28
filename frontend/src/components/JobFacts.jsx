export function JobFacts({ job }) {
  return (
    <dl className="facts">
      <div><dt>Salary</dt><dd>{job.salary}</dd></div>
      <div><dt>Position</dt><dd>{job.position}</dd></div>
      <div><dt>Type</dt><dd>{job.jobType}</dd></div>
      <div><dt>Experience</dt><dd>{job.experienceRequired}</dd></div>
      <div><dt>Openings</dt><dd>{job.numberOfPositions}</dd></div>
    </dl>
  );
}
