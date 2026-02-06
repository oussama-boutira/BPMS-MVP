import { useCallback, useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  Save,
  ArrowLeft,
  PlayCircle,
  Trash2,
  FileText,
  CheckCircle,
  Bell,
  GitBranch,
  Clock,
  User,
  X,
} from "lucide-react";
import { workflowAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./WorkflowBuilder.css";

// Step type configurations
const stepTypeConfig = {
  form: {
    icon: FileText,
    color: "#3b82f6",
    bgColor: "#eff6ff",
    label: "Form",
    description: "Collect data from user",
  },
  approval: {
    icon: CheckCircle,
    color: "#10b981",
    bgColor: "#ecfdf5",
    label: "Approval",
    description: "Requires approval to proceed",
  },
  notification: {
    icon: Bell,
    color: "#f59e0b",
    bgColor: "#fffbeb",
    label: "Notification",
    description: "Send notification to users",
  },
  condition: {
    icon: GitBranch,
    color: "#8b5cf6",
    bgColor: "#f5f3ff",
    label: "Condition",
    description: "Branch based on conditions",
  },
  timer: {
    icon: Clock,
    color: "#ec4899",
    bgColor: "#fdf2f8",
    label: "Timer",
    description: "Wait for specified duration",
  },
  assignment: {
    icon: User,
    color: "#06b6d4",
    bgColor: "#ecfeff",
    label: "Assignment",
    description: "Assign task to user/group",
  },
};

// Custom Start Node
const StartNode = ({ data }) => {
  return (
    <div className="start-node-custom">
      <div className="start-icon">▶</div>
      <span>Start</span>
      <Handle
        type="source"
        position={Position.Bottom}
        className="custom-handle"
      />
    </div>
  );
};

// Custom End Node
const EndNode = ({ data }) => {
  return (
    <div className="end-node-custom">
      <Handle type="target" position={Position.Top} className="custom-handle" />
      <div className="end-icon">⬛</div>
      <span>End</span>
    </div>
  );
};

// Custom Step Node with handles
const StepNode = ({ data, selected }) => {
  const config = stepTypeConfig[data.stepType] || stepTypeConfig.form;
  const Icon = config.icon;

  return (
    <div
      className={`step-node-custom ${selected ? "selected" : ""}`}
      style={{ borderColor: selected ? config.color : "transparent" }}
    >
      <Handle type="target" position={Position.Top} className="custom-handle" />
      <div
        className="step-node-icon"
        style={{ backgroundColor: config.bgColor }}
      >
        <Icon size={20} color={config.color} />
      </div>
      <div className="step-node-content">
        <span className="step-node-label">{data.label}</span>
        <span className="step-node-type" style={{ color: config.color }}>
          {config.label}
        </span>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="custom-handle"
      />
    </div>
  );
};

const defaultNodes = [
  {
    id: "start",
    type: "startNode",
    data: { label: "Start" },
    position: { x: 250, y: 0 },
    draggable: false,
  },
  {
    id: "end",
    type: "endNode",
    data: { label: "End" },
    position: { x: 250, y: 400 },
    draggable: false,
  },
];

const defaultEdges = [
  {
    id: "e-start-end",
    source: "start",
    target: "end",
    type: "smoothstep",
    animated: true,
    style: { strokeWidth: 2, stroke: "#0d9488" },
    markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
  },
];

export default function WorkflowBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizationStore();
  const [workflow, setWorkflow] = useState(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(defaultEdges);
  const [workflowName, setWorkflowName] = useState("");
  const [workflowDescription, setWorkflowDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [showPanel, setShowPanel] = useState(false);

  const nodeTypes = useMemo(
    () => ({
      startNode: StartNode,
      endNode: EndNode,
      stepNode: StepNode,
    }),
    [],
  );

  // Track the actual workflow ID (handles both new and existing workflows)
  const [workflowId, setWorkflowId] = useState(id === "new" ? null : id);
  const isNew = !workflowId;

  useEffect(() => {
    // Update workflowId when URL param changes (after navigation)
    if (id && id !== "new") {
      setWorkflowId(id);
    }
  }, [id]);

  useEffect(() => {
    if (workflowId && currentOrganization?.id) {
      loadWorkflow();
    }
  }, [workflowId, currentOrganization?.id]);

  const loadWorkflow = async () => {
    try {
      const res = await workflowAPI.getById(currentOrganization.id, workflowId);
      const wf = res.data.data;
      setWorkflow(wf);
      setWorkflowName(wf.name);
      setWorkflowDescription(wf.description || "");

      if (wf.steps?.length > 0) {
        const stepNodes = wf.steps.map((step, index) => ({
          id: step.id,
          type: "stepNode",
          data: {
            label: step.name,
            stepType: step.step_type,
            step: step,
          },
          position: { x: 250, y: 100 + index * 120 },
        }));

        const allNodes = [
          defaultNodes[0],
          ...stepNodes,
          {
            ...defaultNodes[1],
            position: { x: 250, y: 100 + wf.steps.length * 120 },
          },
        ];
        setNodes(allNodes);

        // Create edges
        const newEdges = [];
        newEdges.push({
          id: "e-start-first",
          source: "start",
          target: stepNodes[0].id,
          type: "smoothstep",
          animated: true,
          style: { strokeWidth: 2, stroke: "#0d9488" },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
        });

        for (let i = 0; i < stepNodes.length - 1; i++) {
          newEdges.push({
            id: `e-${stepNodes[i].id}-${stepNodes[i + 1].id}`,
            source: stepNodes[i].id,
            target: stepNodes[i + 1].id,
            type: "smoothstep",
            animated: true,
            style: { strokeWidth: 2, stroke: "#0d9488" },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
          });
        }

        newEdges.push({
          id: "e-last-end",
          source: stepNodes[stepNodes.length - 1].id,
          target: "end",
          type: "smoothstep",
          animated: true,
          style: { strokeWidth: 2, stroke: "#0d9488" },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
        });

        setEdges(newEdges);
      }
    } catch (error) {
      console.error("Failed to load workflow:", error);
    }
  };

  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "smoothstep",
            animated: true,
            style: { strokeWidth: 2, stroke: "#0d9488" },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
          },
          eds,
        ),
      ),
    [setEdges],
  );

  const onNodeClick = useCallback((event, node) => {
    if (node.id !== "start" && node.id !== "end") {
      setSelectedNode(node);
      setShowPanel(true);
    } else {
      setSelectedNode(null);
      setShowPanel(false);
    }
  }, []);

  const addStep = async (stepType) => {
    const stepName = prompt(
      `Enter ${stepTypeConfig[stepType].label} step name:`,
    );
    if (!stepName) return;

    const newId = `step-${Date.now()}`;

    // Calculate position - insert before end node
    const stepNodes = nodes.filter((n) => n.type === "stepNode");
    const yPos = 100 + stepNodes.length * 120;

    const newNode = {
      id: newId,
      type: "stepNode",
      data: { label: stepName, stepType },
      position: { x: 250, y: yPos },
    };

    // Update end node position
    setNodes((nds) => {
      const updatedNodes = nds.map((n) =>
        n.id === "end" ? { ...n, position: { x: 250, y: yPos + 120 } } : n,
      );
      return [...updatedNodes, newNode];
    });

    // Update edges
    setEdges((eds) => {
      // Remove edge going to end
      const withoutEndEdge = eds.filter((e) => e.target !== "end");

      // Find the last node before end
      const lastSourceToEnd = eds.find((e) => e.target === "end");
      const previousNodeId = lastSourceToEnd?.source || "start";

      return [
        ...withoutEndEdge,
        {
          id: `e-${previousNodeId}-${newId}`,
          source: previousNodeId,
          target: newId,
          type: "smoothstep",
          animated: true,
          style: { strokeWidth: 2, stroke: "#0d9488" },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
        },
        {
          id: `e-${newId}-end`,
          source: newId,
          target: "end",
          type: "smoothstep",
          animated: true,
          style: { strokeWidth: 2, stroke: "#0d9488" },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
        },
      ];
    });

    if (!isNew && workflow) {
      try {
        await workflowAPI.addStep(currentOrganization.id, workflow.id, {
          name: stepName,
          step_type: stepType,
          order_index: stepNodes.length,
        });
      } catch (error) {
        console.error("Failed to add step:", error);
      }
    }
  };

  const updateNodeData = (field, value) => {
    if (!selectedNode) return;

    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id
          ? { ...n, data: { ...n.data, [field]: value } }
          : n,
      ),
    );
    setSelectedNode((prev) => ({
      ...prev,
      data: { ...prev.data, [field]: value },
    }));
  };

  const deleteNode = async () => {
    if (
      !selectedNode ||
      selectedNode.id === "start" ||
      selectedNode.id === "end"
    )
      return;

    // Find incoming and outgoing edges
    const incomingEdge = edges.find((e) => e.target === selectedNode.id);
    const outgoingEdge = edges.find((e) => e.source === selectedNode.id);

    setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));

    // Reconnect edges
    setEdges((eds) => {
      const filteredEdges = eds.filter(
        (e) => e.source !== selectedNode.id && e.target !== selectedNode.id,
      );

      if (incomingEdge && outgoingEdge) {
        return [
          ...filteredEdges,
          {
            id: `e-${incomingEdge.source}-${outgoingEdge.target}`,
            source: incomingEdge.source,
            target: outgoingEdge.target,
            type: "smoothstep",
            animated: true,
            style: { strokeWidth: 2, stroke: "#0d9488" },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#0d9488" },
          },
        ];
      }
      return filteredEdges;
    });

    setSelectedNode(null);
    setShowPanel(false);
  };

  const saveWorkflow = async () => {
    if (!workflowName.trim()) {
      alert("Please enter a workflow name");
      return;
    }

    if (!currentOrganization?.id) {
      alert("No organization selected. Please select an organization first.");
      return;
    }

    console.log("Saving workflow:", {
      isNew,
      workflowId,
      id,
      orgId: currentOrganization.id,
      currentOrganization: currentOrganization, // Log full org object
    });
    console.log("Request payload will be:", {
      name: workflowName,
      description: workflowDescription,
      config: {},
      organization_id: currentOrganization.id,
    });

    setSaving(true);
    try {
      if (isNew) {
        console.log("Creating new workflow...");
        const res = await workflowAPI.create(currentOrganization.id, {
          name: workflowName,
          description: workflowDescription,
          config: {},
        });

        console.log("Workflow created:", res.data);
        const newWorkflowId = res.data.data.id;

        const stepNodes = nodes.filter((n) => n.type === "stepNode");
        console.log("Adding steps:", stepNodes.length);

        for (let i = 0; i < stepNodes.length; i++) {
          await workflowAPI.addStep(currentOrganization.id, newWorkflowId, {
            name: stepNodes[i].data.label,
            step_type: stepNodes[i].data.stepType || "form",
            order_index: i,
          });
        }

        // Update state to reflect saved workflow
        setWorkflowId(newWorkflowId);
        setWorkflow(res.data.data);

        // Navigate to the new workflow URL
        navigate(`/workflows/${newWorkflowId}`, { replace: true });
        alert("Workflow created successfully!");
      } else {
        console.log("Updating existing workflow:", workflowId);
        if (!workflowId) {
          alert(
            "Error: No workflow ID. Please refresh the page and try again.",
          );
          return;
        }
        await workflowAPI.update(currentOrganization.id, workflowId, {
          name: workflowName,
          description: workflowDescription,
        });
        alert("Workflow saved successfully!");
      }
    } catch (error) {
      console.error("Failed to save workflow:", error);
      console.error("Error details:", error.response?.data);

      // Show detailed validation errors
      const responseData = error.response?.data;
      let errorMessage = "Unknown error";

      if (responseData?.errors && Array.isArray(responseData.errors)) {
        // Validation errors from express-validator
        errorMessage = responseData.errors
          .map((e) => `${e.path || e.param}: ${e.msg}`)
          .join(", ");
      } else if (responseData?.error) {
        errorMessage = responseData.error;
      } else if (error.message) {
        errorMessage = error.message;
      }

      alert(`Failed to save workflow: ${errorMessage}`);
    } finally {
      setSaving(false);
    }
  };

  const publishWorkflow = async () => {
    if (isNew) {
      alert("Please save the workflow first");
      return;
    }

    try {
      await workflowAPI.publish(currentOrganization.id, workflowId);
      alert("Workflow published successfully!");
      loadWorkflow();
    } catch (error) {
      console.error("Failed to publish:", error);
      alert("Failed to publish workflow");
    }
  };

  return (
    <div className="workflow-builder">
      <div className="builder-header">
        <div className="header-left">
          <button
            className="btn btn-ghost"
            onClick={() => navigate("/workflows")}
          >
            <ArrowLeft size={18} />
          </button>
          <div className="header-info">
            <input
              type="text"
              className="workflow-name-input"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              placeholder="Untitled Workflow"
            />
            <input
              type="text"
              className="workflow-desc-input"
              value={workflowDescription}
              onChange={(e) => setWorkflowDescription(e.target.value)}
              placeholder="Add a description..."
            />
          </div>
        </div>
        <div className="header-right">
          <span className="step-count">
            {nodes.filter((n) => n.type === "stepNode").length} steps
          </span>
          <button
            className="btn btn-secondary"
            onClick={saveWorkflow}
            disabled={saving}
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save"}
          </button>
          {!isNew && workflow?.status !== "active" && (
            <button className="btn btn-primary" onClick={publishWorkflow}>
              <PlayCircle size={16} />
              Publish
            </button>
          )}
        </div>
      </div>

      <div className="builder-content">
        <div className="step-palette">
          <h3>Steps</h3>
          <p className="palette-hint">Click to add a step</p>

          {Object.entries(stepTypeConfig).map(([type, config]) => {
            const Icon = config.icon;
            return (
              <button
                key={type}
                className="palette-item"
                onClick={() => addStep(type)}
              >
                <div
                  className="palette-icon"
                  style={{ backgroundColor: config.bgColor }}
                >
                  <Icon size={18} color={config.color} />
                </div>
                <div className="palette-info">
                  <span className="palette-label">{config.label}</span>
                  <span className="palette-desc">{config.description}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flow-container">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            fitView
            snapToGrid
            snapGrid={[15, 15]}
            connectionLineStyle={{ strokeWidth: 2, stroke: "#0d9488" }}
            defaultEdgeOptions={{
              type: "smoothstep",
              animated: true,
              style: { strokeWidth: 2, stroke: "#0d9488" },
            }}
          >
            <Controls />
            <MiniMap
              nodeStrokeColor="#0d9488"
              nodeColor="#fff"
              nodeBorderRadius={8}
            />
            <Background variant="dots" gap={20} size={1} color="#e5e7eb" />
          </ReactFlow>
        </div>

        {showPanel && selectedNode && (
          <div className="properties-panel">
            <div className="panel-header">
              <h3>Step Properties</h3>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowPanel(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="panel-content">
              <div className="form-group">
                <label className="form-label">Step Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={selectedNode.data.label}
                  onChange={(e) => updateNodeData("label", e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Step Type</label>
                <select
                  className="form-input"
                  value={selectedNode.data.stepType}
                  onChange={(e) => updateNodeData("stepType", e.target.value)}
                >
                  {Object.entries(stepTypeConfig).map(([type, config]) => (
                    <option key={type} value={type}>
                      {config.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={selectedNode.data.description || ""}
                  onChange={(e) =>
                    updateNodeData("description", e.target.value)
                  }
                  placeholder="Describe what this step does..."
                  rows={3}
                />
              </div>

              <div className="panel-divider" />

              <button className="btn btn-danger-ghost" onClick={deleteNode}>
                <Trash2 size={16} />
                Delete Step
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
