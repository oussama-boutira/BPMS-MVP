/**
 * Rules Engine - Evaluates conditions stored as JSON
 * Supports: transitions, validations, timeouts, rejections
 */

// Operators supported in rule conditions
const OPERATORS = {
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
  ">": (a, b) => a > b,
  ">=": (a, b) => a >= b,
  "<": (a, b) => a < b,
  "<=": (a, b) => a <= b,
  contains: (a, b) => String(a).includes(String(b)),
  startsWith: (a, b) => String(a).startsWith(String(b)),
  endsWith: (a, b) => String(a).endsWith(String(b)),
  in: (a, b) => Array.isArray(b) && b.includes(a),
  isEmpty: (a) =>
    a === null ||
    a === undefined ||
    a === "" ||
    (Array.isArray(a) && a.length === 0),
  isNotEmpty: (a) =>
    a !== null &&
    a !== undefined &&
    a !== "" &&
    !(Array.isArray(a) && a.length === 0),
};

/**
 * Get a nested value from an object using dot notation
 * @param {Object} obj - The data object
 * @param {string} path - Dot-notation path (e.g., "user.name")
 */
const getNestedValue = (obj, path) => {
  return path.split(".").reduce((current, key) => {
    return current && current[key] !== undefined ? current[key] : undefined;
  }, obj);
};

/**
 * Evaluate a single rule condition
 * @param {Object} rule - { field, operator, value }
 * @param {Object} data - The instance data to evaluate against
 */
const evaluateCondition = (rule, data) => {
  const { field, operator, value } = rule;
  const fieldValue = getNestedValue(data, field);

  const operatorFn = OPERATORS[operator];
  if (!operatorFn) {
    console.warn(`Unknown operator: ${operator}`);
    return false;
  }

  return operatorFn(fieldValue, value);
};

/**
 * Evaluate a compound condition (AND/OR groups)
 * @param {Object} condition - { operator: 'AND'|'OR', rules: [...] }
 * @param {Object} data - The instance data
 */
export const evaluateConditionGroup = (condition, data) => {
  if (!condition || !condition.rules || condition.rules.length === 0) {
    return true; // No conditions = always pass
  }

  const results = condition.rules.map((rule) => {
    // Nested group
    if (rule.operator && rule.rules) {
      return evaluateConditionGroup(rule, data);
    }
    // Simple condition
    return evaluateCondition(rule, data);
  });

  if (condition.operator === "OR") {
    return results.some((r) => r === true);
  }

  // Default to AND
  return results.every((r) => r === true);
};

/**
 * Find the next step based on transition rules
 * @param {Array} rules - Step rules from database
 * @param {Object} data - Instance data
 * @param {Array} allSteps - All workflow steps
 * @returns {Object|null} Next step or null if no transition found
 */
export const findNextStep = (rules, data, allSteps, currentStepIndex) => {
  // Filter transition rules
  const transitionRules = rules.filter((r) => r.rule_type === "transition");

  // Evaluate each transition rule
  for (const rule of transitionRules) {
    if (evaluateConditionGroup(rule.condition, data)) {
      // Find target step
      if (rule.target_step_id) {
        return allSteps.find((s) => s.id === rule.target_step_id) || null;
      }
    }
  }

  // Default: move to next step in order
  return allSteps[currentStepIndex + 1] || null;
};

/**
 * Validate data against validation rules
 * @param {Array} rules - Step rules from database
 * @param {Object} data - Data to validate
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export const validateData = (rules, data) => {
  const validationRules = rules.filter((r) => r.rule_type === "validation");
  const errors = [];

  for (const rule of validationRules) {
    if (!evaluateConditionGroup(rule.condition, data)) {
      errors.push(rule.condition.message || "Validation failed");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Check if timeout conditions are met
 * @param {Array} rules - Step rules
 * @param {Date} stepStartedAt - When the step started
 * @returns {boolean}
 */
export const checkTimeout = (rules, stepStartedAt) => {
  const timeoutRules = rules.filter((r) => r.rule_type === "timeout");

  if (timeoutRules.length === 0) return false;

  const now = new Date();
  const startTime = new Date(stepStartedAt);
  const hoursElapsed = (now - startTime) / (1000 * 60 * 60);

  for (const rule of timeoutRules) {
    const timeoutHours = rule.condition.timeout_hours || 24;
    if (hoursElapsed >= timeoutHours) {
      return true;
    }
  }

  return false;
};

/**
 * Check rejection rules
 * @param {Array} rules - Step rules
 * @param {Object} data - Instance data
 * @returns {Object|null} Rejection info or null
 */
export const checkRejection = (rules, data) => {
  const rejectionRules = rules.filter((r) => r.rule_type === "rejection");

  for (const rule of rejectionRules) {
    if (evaluateConditionGroup(rule.condition, data)) {
      return {
        reason: rule.condition.message || "Rejected based on rules",
        targetStepId: rule.target_step_id, // Step to return to
      };
    }
  }

  return null;
};

export default {
  evaluateConditionGroup,
  findNextStep,
  validateData,
  checkTimeout,
  checkRejection,
};
