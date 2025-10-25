import React, { useState, useRef, useEffect } from "react";

export default function StudentSelect({
  students = [],
  value,
  onChange,
  disabled = false,
  loading = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedStudent = students.find((s) => s.id === value);
  const displayText = selectedStudent
    ? `${selectedStudent.name} ${selectedStudent.lastName}`
    : loading
    ? "Cargando alumnos..."
    : "Seleccioná un alumn@";

  const filteredStudents = students.filter((s) => {
    const fullName = `${s.name} ${s.lastName}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase());
  });

  const handleSelect = (studentId) => {
    onChange(studentId);
    setIsOpen(false);
    setSearchTerm("");
  };

  return (
    <div className="student-select" ref={dropdownRef}>
      <div
        className={`student-select-trigger ${isOpen ? "open" : ""} ${
          disabled ? "disabled" : ""
        } ${selectedStudent ? "filled" : ""}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={!selectedStudent ? "placeholder" : ""}>
          {displayText}
        </span>
        <span className="arrow">{isOpen ? "▲" : "▼"}</span>
      </div>

      {isOpen && (
        <div className="student-select-dropdown">
          <input
            type="text"
            className="student-select-search"
            placeholder="Buscar alumno..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoFocus
          />
          <div className="student-select-options">
            {filteredStudents.length === 0 ? (
              <div className="student-select-empty">
                No se encontraron alumnos
              </div>
            ) : (
              filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className={`student-select-option ${
                    value === student.id ? "selected" : ""
                  }`}
                  onClick={() => handleSelect(student.id)}
                >
                  {student.name} {student.lastName}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
