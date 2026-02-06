import { useCallback, useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Panel,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  Save,
  ArrowLeft,
  Plus,
  PlayCircle,
  Trash2,
  Settings,
} from "lucide-react";
import { workflowAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./WorkflowBuilder.css";

// Custom node component
const StepNode = ({ data, selected }) => {
  return (
    <div className={`step-node ${data.type} ${selected ? "selected" : ""}`}>
      <div className="step-node-header">
        <span className="step-type">{data.stepType}</span>
      </div>
      <div className="step-node-body">
        <span className="step-name">{data.label}</span>
      </div>
    </div>
  );
};

const nodeTypes = {
  stepNode: StepNode,
};

const defaultNodes = [
  {
    id: "start",
    type: "input",
    data: { label: "Start" },
    position: { x: 250, y: 0 },
    className: "start-node",
  },
];

export default function WorkflowBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizationStore();
  const [workflow, setWorkflow] = useState(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [workflowName, setWorkflowName] = useState("");
  const [workflowDescription, setWorkflowDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [showPanel, setShowPanel] = useState(false);

  const isNew = id === "new";

  useEffect(() => {
    if (!isNew && currentOrganization?.id) {
      loadWorkflow();
    }
  }, [id, currentOrganization?.id]);

  const loadWorkflow = async () => {
    try {
      const res = await workflowAPI.getById(currentOrganization.id, id);
      const wf = res.data.data;
      setWorkflow(wf);
      setWorkflowName(wf.name);
      setWorkflowDescription(wf.description || "");

      // Convert steps to nodes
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

        // Create edges between sequential steps
        const stepEdges = wf.steps.slice(0, -1).map((step, index) => ({
          id: `e${step.id}-${wf.steps[index + 1].id}`,
          source: step.id,
          target: wf.steps[index + 1].id,
          animated: true,
        }));

        setNodes([...defaultNodes, ...stepNodes]);

        // Connect start to first step
        if (stepNodes.length > 0) {
          setEdges([
            {
              id: "e-start",
              source: "start",
              target: stepNodes[0].id,
              animated: true,
            },
            ...stepEdges,
          ]);
        }
      }
    } catch (error) {
      console.error("Failed to load workflow:", error);
    }
  };

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges],
  );

  const onNodeClick = useCallback((event, node) => {
    if (node.id !== "start") {
      setSelectedNode(node);
      setShowPanel(true);
    }
  }, []);

  const addStep = async (stepType) => {
    const stepName = prompt("Enter step name:");
    if (!stepName) return;

    const newId = `step-${Date.now()}`;
    const yPos = 100 + (nodes.length - 1) * 120;

    const newNode = {
      id: newId,
      type: "stepNode",
      data: { label: stepName, stepType },
      position: { x: 250, y: yPos },
    };

    setNodes((nds) => [...nds, newNode]);

    // Connect to last node
    const lastNode = nodes[nodes.length - 1];
    if (lastNode) {
      setEdges((eds) => [
        ...eds,
        {
          id: `e${lastNode.id}-${newId}`,
          source: lastNode.id,
          target: newId,
          animated: true,
        },
      ]);
    }

    // If editing existing workflow, save step to backend
    if (!isNew && workflow) {
      try {
        await workflowAPI.addStep(currentOrganization.id, workflow.id, {
          name: stepName,
          step_type: stepType,
          order_index: nodes.length - 1,
        });
      } catch (error) {
        console.error("Failed to add step:", error);
      }
    }
  };

  const deleteNode = async () => {
    if (!selectedNode || selectedNode.id === "start") return;

    setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));
    setEdges((eds) =>
      eds.filter(
        (e) => e.source !== selectedNode.id && e.target !== selectedNode.id,
      ),
    );
    setSelectedNode(null);
    setShowPanel(false);
  };

  const saveWorkflow = async () => {
    if (!workflowName.trim()) {
      alert("Please enter a workflow name");
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        const res = await workflowAPI.create(currentOrganization.id, {
          name: workflowName,
          description: workflowDescription,
          config: {},
        });

        // Save steps
        const stepNodes = nodes.filter((n) => n.id !== "start");
        for (let i = 0; i < stepNodes.length; i++) {
          await workflowAPI.addStep(currentOrganization.id, res.data.data.id, {
            name: stepNodes[i].data.label,
            step_type: stepNodes[i].data.stepType || "form",
            order_index: i,
          });
        }

        navigate(`/workflows/${res.data.data.id}`);
      } else {
        await workflowAPI.update(currentOrganization.id, id, {
          name: workflowName,
          description: workflowDescription,
        });
      }
    } catch (error) {
      console.error("Failed to save workflow:", error);
      alert("Failed to save workflow");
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
      await workflowAPI.publish(currentOrganization.id, id);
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
          <input
            type="text"
            className="workflow-name-input"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            placeholder="Workflow name..."
          />
        </div>
        <div className="header-right">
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
          <h3>Add Step</h3>
          <button className="palette-item" onClick={() => addStep("form")}>
            <span className="palette-icon form">📝</span>
            Form
          </button>
          <button className="palette-item" onClick={() => addStep("approval")}>
            <span className="palette-icon approval">✅</span>
            Approval
          </button>
          <button
            className="palette-item"
            onClick={() => addStep("notification")}
          >
            <span className="palette-icon notification">🔔</span>
            Notification
          </button>
          <button className="palette-item" onClick={() => addStep("condition")}>
            <span className="palette-icon condition">🔀</span>
            Condition
          </button>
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
          >
            <Controls />
            <MiniMap />
            <Background variant="dots" gap={12} size={1} />
          </ReactFlow>
        </div>

        {showPanel && selectedNode && (
          <div className="properties-panel">
            <div className="panel-header">
              <h3>Step Properties</h3>
              <button
                className="btn btn-ghost"
                onClick={() => setShowPanel(false)}
              >
                ×
              </button>
            </div>
            <div className="panel-content">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={selectedNode.data.label}
                  readOnly
                />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <input
                  type="text"
                  className="form-input"
                  value={selectedNode.data.stepType}
                  readOnly
                />
              </div>
              <button className="btn btn-ghost delete-btn" onClick={deleteNode}>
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
