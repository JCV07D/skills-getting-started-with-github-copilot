document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const currentYear = document.getElementById("current-year");

  currentYear.textContent = new Date().getFullYear();

  function createParticipantList(activityName, participants) {
    const section = document.createElement("div");
    section.className = "participants";

    const heading = document.createElement("h5");
    heading.textContent = `Participants (${participants.length})`;
    section.appendChild(heading);

    if (participants.length === 0) {
      const empty = document.createElement("p");
      empty.className = "no-participants";
      empty.textContent = "Be the first to sign up!";
      section.appendChild(empty);
      return section;
    }

    const list = document.createElement("ul");
    participants.forEach((participant) => {
      const item = document.createElement("li");

      const participantName = document.createElement("span");
      participantName.textContent = participant;

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-participant";
      deleteButton.textContent = "\u2715";
      deleteButton.title = `Unregister ${participant}`;
      deleteButton.setAttribute("aria-label", `Unregister ${participant} from ${activityName}`);
      deleteButton.addEventListener("click", () =>
        unregisterParticipant(activityName, participant)
      );

      item.append(participantName, deleteButton);
      list.appendChild(item);
    });
    section.appendChild(list);
    return section;
  }

  async function unregisterParticipant(activityName, email) {
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activityName)}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      messageDiv.textContent =
        response.ok ? result.message : result.detail || "An error occurred";
      messageDiv.className = response.ok ? "success" : "error";
      messageDiv.classList.remove("hidden");

      if (response.ok) {
        await fetchActivities();
      }

      window.setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister participant. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    }
  }

  async function fetchActivities() {
    try {
      const response = await fetch(`/activities?timestamp=${Date.now()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Unable to load activities (${response.status})`);
      }

      const activities = await response.json();
      activitiesList.innerHTML = "";
      activitySelect.innerHTML =
        '<option value="">-- Select an activity --</option>';

      Object.entries(activities).forEach(([name, details]) => {
        const spotsLeft = details.max_participants - details.participants.length;
        const card = document.createElement("article");
        card.className = "activity-card";

        const title = document.createElement("h4");
        title.textContent = name;

        const description = document.createElement("p");
        description.textContent = details.description;

        const schedule = document.createElement("p");
        const scheduleLabel = document.createElement("strong");
        scheduleLabel.textContent = "Schedule:";
        schedule.append(scheduleLabel, document.createTextNode(` ${details.schedule}`));

        const availability = document.createElement("p");
        availability.className =
          spotsLeft > 0 ? "availability" : "availability full";
        const availabilityLabel = document.createElement("strong");
        availabilityLabel.textContent = "Availability:";
        availability.append(
          availabilityLabel,
          document.createTextNode(
            ` ${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`
          )
        );

        card.append(
          title,
          description,
          schedule,
          availability,
          createParticipantList(name, details.participants)
        );
        activitiesList.appendChild(card);

        const option = document.createElement("option");
        option.value = name;
        option.textContent =
          spotsLeft > 0 ? name : `${name} (Full)`;
        option.disabled = spotsLeft <= 0;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML =
        '<p class="loading-message">Failed to load activities. Please try again later.</p>';
      console.error("Error fetching activities:", error);
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );
      const result = await response.json();

      messageDiv.textContent =
        response.ok ? result.message : result.detail || "An error occurred";
      messageDiv.className = response.ok ? "success" : "error";
      messageDiv.classList.remove("hidden");

      if (response.ok) {
        signupForm.reset();
        await fetchActivities();
      }

      window.setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  fetchActivities();
});
