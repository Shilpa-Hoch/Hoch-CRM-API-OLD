module.exports.calculateProgressPercentage = (startDate, endDate) => {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.max(1, (end - start) / (1000 * 60 * 60 * 24)); // Ensure totalDays is at least 1 to avoid division by zero
  const elapsedDays = Math.max(0, (now - start) / (1000 * 60 * 60 * 24)); // calculates the number of elapsed days from the start date to the current date

  const progressPercentage = Math.min(100, (elapsedDays / totalDays) * 100);

  return progressPercentage.toFixed(2); // Return the percentage with two decimal places
};

module.exports.calculateCompletedTasksPercentage = (tasks) => {
  if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
    return 0;
  }

  const totalTasks = tasks.length;
  const completedTasks = tasks.reduce(
    (count, task) => (task.taskStatus === "completed" ? count + 1 : count),
    0
  );

  // Calculate percentage and round to 2 decimal places
  const completionPercentage = (completedTasks / totalTasks) * 100;
  return Math.round(completionPercentage * 100) / 100;
};
